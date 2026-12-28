<?php
/** Cosmos: piezas comunes de la API. Compatible con PHP 7.4 en adelante. */

class Fallo extends Exception
{
    public $codigo;
    public $estado;
    public function __construct($estado, $codigo, $mensaje)
    {
        parent::__construct($mensaje);
        $this->estado = $estado;
        $this->codigo = $codigo;
    }
}

function ajuste($k)
{
    static $c = null;
    if ($c === null) {
        $f = getenv('COSMOS_CONFIG') ?: __DIR__ . '/config.php';
        if (!is_file($f)) throw new Fallo(503, 'sin-config', 'Las cuentas aún no están configuradas en este servidor.');
        $c = (require $f) + (require __DIR__ . '/config.example.php');
    }
    return $c[$k];
}

/** Lo que se cambia desde el panel. Si no se ha tocado, vale lo de config.php. */
function ajuste_vivo($k)
{
    $v = q('SELECT valor FROM cosmos_ajustes WHERE clave = ?', [$k])->fetchColumn();
    return $v === false ? (string) ajuste($k) : $v;
}

function modo_registro()
{
    $m = ajuste_vivo('registro');
    return in_array($m, ['abierto', 'invitacion'], true) ? $m : 'cerrado';
}

function db()
{
    static $pdo = null;
    if (!$pdo) {
        $pdo = new PDO('mysql:host=' . ajuste('db_host') . ';dbname=' . ajuste('db_name') . ';charset=utf8mb4', ajuste('db_user'), ajuste('db_pass'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec("SET time_zone = '+00:00', sql_mode = 'STRICT_ALL_TABLES'");
    }
    return $pdo;
}

function q($sql, array $v = [])
{
    $s = db()->prepare($sql);
    $s->execute($v);
    return $s;
}

function ahora($mas = 0) { return gmdate('Y-m-d H:i:s', time() + $mas); }

function responder($d, $estado = 200)
{
    http_response_code($estado);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
}

/** Cuerpo JSON de un POST. La cabecera X-Cosmos impide que otra web lance la petición con tu sesión. */
function entrada()
{
    static $d = null;
    if ($d !== null) return $d;
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') throw new Fallo(405, 'metodo', 'Esta acción necesita POST.');
    if (($_SERVER['HTTP_X_COSMOS'] ?? '') !== '1' || stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) throw new Fallo(403, 'origen', 'Petición no admitida.');
    $d = json_decode((string) file_get_contents('php://input', false, null, 0, 2000000), true);
    if (!is_array($d)) { $d = null; throw new Fallo(400, 'datos', 'No se han entendido los datos.'); }
    return $d;
}

/** Texto limpio de la entrada, cortado a su máximo. */
function texto($k, $max, $de = null)
{
    $v = $de === null ? entrada() : $de;
    $v = $v[$k] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) return '';
    return mb_substr(trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $v)), 0, $max);
}

function correo()
{
    $e = mb_strtolower(texto('email', 190));
    if (!filter_var($e, FILTER_VALIDATE_EMAIL)) throw new Fallo(422, 'email', 'Ese correo no parece válido.');
    return $e;
}

function clave_nueva()
{
    $c = entrada()['clave'] ?? '';
    if (!is_string($c) || mb_strlen($c) < 10) throw new Fallo(422, 'clave', 'La contraseña necesita al menos 10 caracteres.');
    if (strlen($c) > 72 || strpos($c, "\0") !== false) throw new Fallo(422, 'clave', 'Esa contraseña es demasiado larga.');
    return $c;
}

/* ---------- frenos ---------- */

function llave($que, $quien) { return hash('sha256', $que . '|' . $quien); }

/** Cuenta un intento y corta si se pasa del máximo en esos minutos. */
function freno($que, $quien, $max, $minutos)
{
    $k = llave($que, $quien);
    if ((int) q('SELECT COUNT(*) FROM cosmos_intentos WHERE llave = ? AND cuando > ?', [$k, ahora(-60 * $minutos)])->fetchColumn() >= $max) {
        throw new Fallo(429, 'espera', 'Demasiados intentos seguidos. Prueba dentro de un rato.');
    }
    q('INSERT INTO cosmos_intentos (llave, cuando) VALUES (?, ?)', [$k, ahora()]);
}

function ip() { return $_SERVER['REMOTE_ADDR'] ?? ''; }

function limpiar()
{
    q('DELETE FROM cosmos_intentos WHERE cuando < ?', [ahora(-86400)]);
    q('DELETE FROM cosmos_sesiones WHERE caduca < ?', [ahora()]);
    q('DELETE FROM cosmos_enlaces WHERE caduca < ?', [ahora()]);
    q('DELETE FROM cosmos_actividad WHERE cuando < ?', [ahora(-180 * 86400)]);
    q('DELETE FROM cosmos_denuncias WHERE resuelta < ?', [ahora(-180 * 86400)]);
}

/** Línea en el registro de actividad. `detalle` nunca lleva correos ni contenido privado. */
function anotar($que, $uid, $autor = null, $detalle = '')
{
    q('INSERT INTO cosmos_actividad (cuando, que, usuario_id, autor_id, detalle) VALUES (?, ?, ?, ?, ?)', [ahora(), $que, $uid, $autor, mb_substr($detalle, 0, 190)]);
}

/* ---------- sesión ---------- */

const GALLETA = 'cosmos_sid';
const DIAS = 30;

function galleta($valor, $caduca)
{
    $segura = stripos(ajuste('url'), 'https://') === 0;
    setcookie(GALLETA, $valor, ['expires' => $caduca, 'path' => '/', 'secure' => $segura, 'httponly' => true, 'samesite' => 'Lax']);
}

function abrir_sesion($uid)
{
    $t = bin2hex(random_bytes(32));
    q('INSERT INTO cosmos_sesiones (hash, usuario_id, caduca) VALUES (?, ?, ?)', [hash('sha256', $t), $uid, ahora(DIAS * 86400)]);
    galleta($t, time() + DIAS * 86400);
}

function cerrar_sesion()
{
    $t = $_COOKIE[GALLETA] ?? '';
    if (is_string($t) && $t !== '') q('DELETE FROM cosmos_sesiones WHERE hash = ?', [hash('sha256', $t)]);
    galleta('', 1);
}

function usuario()
{
    $t = $_COOKIE[GALLETA] ?? '';
    if (!is_string($t) || !preg_match('/^[0-9a-f]{64}$/', $t)) return null;
    return q('SELECT u.id, u.email, u.clave, i.nombre, i.forma, i.cielo, i.publica, i.direccion, i.vetada FROM cosmos_sesiones s JOIN cosmos_usuarios u ON u.id = s.usuario_id JOIN cosmos_islas i ON i.usuario_id = u.id WHERE s.hash = ? AND s.caduca > ? AND u.suspendida IS NULL', [hash('sha256', $t), ahora()])->fetch() ?: null;
}

function exigir_usuario()
{
    $u = usuario();
    if (!$u) throw new Fallo(401, 'sesion', 'Tu sesión ha caducado. Vuelve a entrar.');
    return $u;
}

/** Lo demás cae en cascada. En la actividad quedan las líneas, sin nombre ni títulos. */
function borrar_cuenta($uid)
{
    q("UPDATE cosmos_actividad SET detalle = '' WHERE usuario_id = ?", [$uid]);
    q('DELETE FROM cosmos_usuarios WHERE id = ?', [$uid]);
}

function es_admin($email)
{
    return in_array(mb_strtolower($email), array_map('mb_strtolower', array_filter((array) ajuste('admins'), 'is_string')), true);
}

/** Sin esto la política de privacidad está a medias. */
function privacidad_lista() { return trim(ajuste_vivo('titular')) !== '' && filter_var(ajuste_vivo('contacto'), FILTER_VALIDATE_EMAIL) !== false; }

function exigir_admin()
{
    $u = exigir_usuario();
    if (!es_admin($u['email'])) throw new Fallo(403, 'admin', 'Esta cuenta no administra el sitio.');
    return $u;
}

function ficha($u)
{
    // `llave` identifica la cuenta en el navegador sin enseñar el número interno.
    return $u ? ['llave' => substr(hash('sha256', 'cosmos|' . $u['id'] . '|' . $u['email']), 0, 16), 'email' => $u['email'], 'admin' => es_admin($u['email']), 'isla' => ['nombre' => $u['nombre'], 'forma' => $u['forma'], 'cielo' => $u['cielo'], 'publica' => (bool) $u['publica'], 'direccion' => (string) $u['direccion'], 'vetada' => (bool) $u['vetada']]] : null;
}

/* ---------- correo ---------- */

/** Enlace de un solo uso. Va tras la almohadilla: así no queda en los registros del servidor. */
function enlace($uid, $uso, $horas)
{
    $t = bin2hex(random_bytes(32));
    q('DELETE FROM cosmos_enlaces WHERE usuario_id = ? AND uso = ?', [$uid, $uso]);
    q('INSERT INTO cosmos_enlaces (hash, usuario_id, uso, caduca) VALUES (?, ?, ?, ?)', [hash('sha256', $t), $uid, $uso, ahora($horas * 3600)]);
    return rtrim(ajuste('url'), '/') . '/cosmos.html#cuenta/' . $uso . '/' . $t;
}

function duenio_enlace($uso)
{
    $h = hash('sha256', texto('token', 64));
    $uid = q('SELECT usuario_id FROM cosmos_enlaces WHERE hash = ? AND uso = ? AND caduca > ?', [$h, $uso, ahora()])->fetchColumn();
    if (!$uid) throw new Fallo(410, 'enlace', 'Ese enlace ya se ha usado o ha caducado. Pide otro.');
    return (int) $uid;
}

function gastar_enlace($uso)
{
    $uid = duenio_enlace($uso);
    if (!q('DELETE FROM cosmos_enlaces WHERE hash = ?', [hash('sha256', texto('token', 64))])->rowCount()) throw new Fallo(410, 'enlace', 'Ese enlace ya se ha usado o ha caducado. Pide otro.');
    return $uid;
}

function enviar($para, $asunto, $cuerpo)
{
    if ($f = ajuste('correo_archivo')) { file_put_contents($f, json_encode([$para, $asunto, $cuerpo], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX); return; }
    $de = ajuste('correo_de');
    $cab = "From: =?UTF-8?B?" . base64_encode('Sangar Cosmos') . "?= <$de>\r\nReply-To: $de\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64";
    if (!@mail($para, '=?UTF-8?B?' . base64_encode($asunto) . '?=', chunk_split(base64_encode($cuerpo)), $cab)) {
        error_log('Cosmos: mail() ha fallado');
        throw new Fallo(502, 'correo', 'No hemos podido enviar el correo. Prueba más tarde.');
    }
}

/* ---------- imágenes ---------- */

/** Comprueba que es una foto de verdad y la rehace, para no guardar nada escondido dentro. */
function imagen($src)
{
    if (!is_string($src) || !preg_match('#^data:image/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $src, $m)) return null;
    $b = base64_decode($m[1], true);
    if ($b === false || strlen($b) > 600000) return null;
    $i = @getimagesizefromstring($b);
    if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $i[0] > 2000 || $i[1] > 2000) return null;
    if (function_exists('imagecreatefromstring')) {
        $g = @imagecreatefromstring($b);
        if (!$g) return null;
        $l = imagecreatetruecolor($i[0], $i[1]);
        imagefill($l, 0, 0, imagecolorallocate($l, 255, 255, 255));
        imagecopy($l, $g, 0, 0, 0, 0, $i[0], $i[1]);
        ob_start(); imagejpeg($l, null, 82); $b = ob_get_clean();
        return ['image/jpeg', $b];
    }
    return [$i['mime'], $b];
}
