<?php
/**
 * Cosmos: API de cuentas, islas y recursos. Todo entra por aquí: api/index.php?r=ruta
 * Cada consulta de recursos lleva el usuario de la sesión: nadie ve ni toca lo ajeno.
 */
require __DIR__ . '/lib.php';

const FORMAS = ['observatorio', 'puerto', 'palacio', 'cascada', 'teatro', 'faro', 'monolitos', 'zigurat'];
const CIELOS = ['noche', 'laguna', 'malva', 'niebla', 'ocaso', 'arena', 'alba', 'lila'];
const MAX_RECURSOS = 500;
const MAX_FOTOS = 100 * 1024 * 1024; // por cuenta: las fotos viven en la base de datos

const MOTIVOS = ['ilegal' => 'es ilegal', 'odio' => 'odio o acoso', 'sexual' => 'sexual o violento', 'derechos' => 'usa algo mío sin permiso', 'datos' => 'enseña datos de alguien', 'spam' => 'spam o engaño', 'otro' => 'otra cosa'];

/** Nombre de la API => columna y máximo. */
const CAMPOS = ['title' => ['titulo', 140], 'note' => ['nota', 20000], 'group' => ['grupo', 60], 'url' => ['enlace', 2000], 'ref' => ['recurso', 120]];

function campos(array $d)
{
    $c = [];
    foreach (CAMPOS as $k => list($col, $max)) {
        if (!array_key_exists($k, $d)) continue;
        $c[$col] = texto($k, $max, $d);
        if ($k === 'title' && $c[$col] === '') throw new Fallo(422, 'titulo', 'Falta el título.');
        if ($k === 'url' && $c[$col] !== '' && !preg_match('#^https?://#i', $c[$col])) $c[$col] = '';
    }
    if (array_key_exists('hidden', $d)) $c['oculto'] = $d['hidden'] === true ? 1 : 0;
    return $c;
}

/** Un recurso como lo espera la página. Los ajenos van sin los datos que solo sirven a su dueño. */
function recurso($r, $propio)
{
    $x = ['id' => $r['id'], 'title' => $r['titulo'], 'note' => $r['nota'], 'group' => $r['grupo'], 'url' => $r['enlace'], 'ref' => $r['recurso'], 'image' => $r['imagen_id'] ?: '', 'at' => (int) $r['creado']];
    return $propio ? $x + ['client' => $r['cliente'], 'hidden' => (bool) $r['oculto'], 'removed' => (bool) $r['retirado']] : $x;
}

function guardar_isla($uid, array $d)
{
    $n = texto('nombre', 40, $d);
    if ($n === '') throw new Fallo(422, 'nombre', 'Ponle un nombre a tu isla.');
    $f = in_array($d['forma'] ?? '', FORMAS, true) ? $d['forma'] : FORMAS[0];
    $c = in_array($d['cielo'] ?? '', CIELOS, true) ? $d['cielo'] : CIELOS[0];
    q('INSERT INTO cosmos_islas (usuario_id, nombre, forma, cielo) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), forma = VALUES(forma), cielo = VALUES(cielo)', [$uid, $n, $f, $c]);
    return ['nombre' => $n, 'forma' => $f, 'cielo' => $c];
}

function correo_alta($uid, $email)
{
    enviar($email, 'Confirma tu isla en Sangar Cosmos', "Hola:\n\nAbre este enlace y escribe la contraseña que elegiste para confirmar tu correo y estrenar tu isla. Vale 24 horas.\n\n" . enlace($uid, 'verificar', 24) . "\n\nSi no has sido tú, no hagas nada.\n");
}

/** Abre la sesión de una cuenta con el correo confirmado y la contraseña ya comprobada. */
function dejar_pasar($uid)
{
    $u = q('SELECT u.id, u.email, u.suspendida, i.nombre, i.forma, i.cielo, i.publica, i.direccion, i.vetada FROM cosmos_usuarios u JOIN cosmos_islas i ON i.usuario_id = u.id WHERE u.id = ?', [$uid])->fetch();
    if ($u['suspendida']) throw new Fallo(403, 'suspendida', 'Tu cuenta está suspendida. Escribe a ' . ajuste('correo_de') . ' si crees que es un error.');
    cerrar_sesion(); abrir_sesion((int) $uid);
    q('UPDATE cosmos_usuarios SET visto = ? WHERE id = ?', [ahora(), $uid]); anotar('entrada', $uid);
    return ['usuario' => ficha($u)];
}

$rutas = [
    'yo' => function () {
        if ($u = usuario()) q('UPDATE cosmos_usuarios SET visto = ? WHERE id = ? AND (visto IS NULL OR visto < ?)', [ahora(), $u['id'], ahora(-3600)]);
        return ['usuario' => ficha($u), 'registro' => modo_registro()];
    },

    'registro' => function () {
        $modo = modo_registro(); $codigo = ajuste_vivo('codigo_invitacion');
        if ($modo === 'cerrado') throw new Fallo(403, 'cerrado', 'Ahora mismo no se admiten cuentas nuevas.');
        freno('registro-ip', ip(), 10, 60);
        if ($modo === 'invitacion' && ($codigo === '' || !hash_equals($codigo, texto('invitacion', 100)))) throw new Fallo(403, 'invitacion', 'Ese código de invitación no es correcto.');
        $email = correo(); $hash = password_hash(clave_nueva(), PASSWORD_DEFAULT);
        if (texto('nombre', 40) === '') throw new Fallo(422, 'nombre', 'Ponle un nombre a tu isla.');
        freno('correo', $email, 4, 60);
        $u = q('SELECT id, verificado FROM cosmos_usuarios WHERE email = ?', [$email])->fetch();
        // La respuesta es la misma exista o no la cuenta: no se puede usar para averiguar quién está.
        if ($u && $u['verificado']) {
            enviar($email, 'Ya tienes una isla en Sangar Cosmos', "Hola:\n\nAlguien ha intentado crear una cuenta con este correo, pero ya tienes una. Entra aquí:\n\n" . rtrim(ajuste('url'), '/') . "/cosmos.html\n\nSi no recuerdas la contraseña, pide otra desde la misma ventana.\n");
        } else {
            db()->beginTransaction();
            if ($u) { $uid = (int) $u['id']; q('UPDATE cosmos_usuarios SET clave = ? WHERE id = ?', [$hash, $uid]); }
            else { q('INSERT INTO cosmos_usuarios (email, clave, creado) VALUES (?, ?, ?)', [$email, $hash, ahora()]); $uid = (int) db()->lastInsertId(); $nueva = true; }
            guardar_isla($uid, entrada()); if (!empty($nueva)) anotar('alta', $uid);
            db()->commit();
            correo_alta($uid, $email);
        }
        return ['ok' => true];
    },

    'verificar' => function () {
        // Pide la contraseña del alta: si otra persona registró tu correo, pulsar el enlace no le regala la cuenta.
        $c = entrada()['clave'] ?? ''; $uid = duenio_enlace('verificar'); freno('verificar', $uid, 8, 15);
        if (!is_string($c) || !password_verify($c, (string) q('SELECT clave FROM cosmos_usuarios WHERE id = ?', [$uid])->fetchColumn())) throw new Fallo(401, 'credenciales', 'Esa no es la contraseña con la que se creó la cuenta.');
        gastar_enlace('verificar');
        if (q('UPDATE cosmos_usuarios SET verificado = ? WHERE id = ? AND verificado IS NULL', [ahora(), $uid])->rowCount()) anotar('confirmada', $uid);
        return dejar_pasar($uid);
    },

    'entrar' => function () {
        $email = correo(); $c = entrada()['clave'] ?? ''; $c = is_string($c) ? $c : '';
        freno('entrar-ip', ip(), 60, 15); freno('entrar', ip() . '|' . $email, 8, 15);
        $u = q('SELECT id, clave, verificado FROM cosmos_usuarios WHERE email = ?', [$email])->fetch();
        // Si no existe se calcula igualmente un hash, para tardar lo mismo.
        if ($u) $bien = password_verify($c, $u['clave']); else { password_hash('nadie', PASSWORD_DEFAULT); $bien = false; }
        if (!$u || !$bien) throw new Fallo(401, 'credenciales', 'El correo o la contraseña no son correctos.');
        if (!$u['verificado']) {
            freno('correo', $email, 4, 60); correo_alta((int) $u['id'], $email);
            throw new Fallo(403, 'sin-verificar', 'Falta confirmar tu correo. Te acabamos de enviar otro enlace.');
        }
        if (password_needs_rehash($u['clave'], PASSWORD_DEFAULT)) q('UPDATE cosmos_usuarios SET clave = ? WHERE id = ?', [password_hash($c, PASSWORD_DEFAULT), $u['id']]);
        q('DELETE FROM cosmos_intentos WHERE llave = ?', [llave('entrar', ip() . '|' . $email)]);
        return dejar_pasar((int) $u['id']);
    },

    'salir' => function () { entrada(); cerrar_sesion(); return ['ok' => true]; },

    'olvido' => function () {
        $email = correo(); freno('olvido-ip', ip(), 10, 60); freno('correo', $email, 4, 60);
        if ($uid = q('SELECT id FROM cosmos_usuarios WHERE email = ?', [$email])->fetchColumn()) {
            enviar($email, 'Cambia tu contraseña de Sangar Cosmos', "Hola:\n\nAbre este enlace para elegir una contraseña nueva. Vale una hora.\n\n" . enlace((int) $uid, 'clave', 1) . "\n\nSi no lo has pedido tú, no hagas nada: la de ahora sigue valiendo.\n");
        }
        return ['ok' => true];
    },

    'clave' => function () {
        $c = clave_nueva(); $uid = gastar_enlace('clave');
        q('UPDATE cosmos_usuarios SET clave = ?, verificado = COALESCE(verificado, ?) WHERE id = ?', [password_hash($c, PASSWORD_DEFAULT), ahora(), $uid]);
        q('DELETE FROM cosmos_sesiones WHERE usuario_id = ?', [$uid]); // se cierran todas las sesiones abiertas
        anotar('clave', $uid);
        return ['ok' => true, 'email' => q('SELECT email FROM cosmos_usuarios WHERE id = ?', [$uid])->fetchColumn()];
    },

    'isla' => function () { $d = entrada(); $u = exigir_usuario(); return ['isla' => guardar_isla($u['id'], $d)]; },

    /** Abre o cierra la isla a las visitas. Al cerrarla conserva su dirección por si vuelve. */
    'publicar' => function () {
        $d = entrada(); $u = exigir_usuario(); $si = ($d['publica'] ?? null) === true; $dir = $si ? texto('direccion', 60) : (string) $u['direccion'];
        if ($si && $u['vetada']) throw new Fallo(403, 'vetada', 'La administración ha cerrado tu isla a las visitas. Escribe a ' . ajuste('correo_de') . '.');
        if ($si && !preg_match('/^(?=.{3,40}$)[a-z0-9]+(-[a-z0-9]+)*$/D', $dir)) throw new Fallo(422, 'direccion', 'La dirección lleva de 3 a 40 letras sin acentos, números o guiones.');
        try { q('UPDATE cosmos_islas SET publica = ?, direccion = ? WHERE usuario_id = ?', [$si ? 1 : 0, $dir === '' ? null : $dir, $u['id']]); }
        catch (PDOException $e) { if ($e->getCode() === '23000') throw new Fallo(409, 'ocupada', 'Esa dirección ya la usa otra isla. Prueba con otra.'); throw $e; }
        if ($si !== (bool) $u['publica']) anotar($si ? 'publicada' : 'cerrada', $u['id']);
        return ['isla' => ['publica' => $si, 'direccion' => $dir]];
    },

    /** Lo que ve cualquiera, con o sin cuenta: isla pública y sin los recursos «Solo para mí». */
    'visita' => function () {
        $dir = $_GET['isla'] ?? '';
        $i = q('SELECT i.usuario_id, i.nombre, i.forma, i.cielo FROM cosmos_islas i JOIN cosmos_usuarios u ON u.id = i.usuario_id WHERE i.direccion = ? AND i.publica = 1 AND u.suspendida IS NULL', [is_string($dir) && preg_match('/^[a-z0-9-]{3,40}$/D', $dir) ? $dir : ''])->fetch();
        if (!$i) throw new Fallo(404, 'no-existe', 'Esa isla no existe o ya no es pública.');
        $f = q('SELECT id, titulo, nota, grupo, enlace, recurso, imagen_id, creado FROM cosmos_recursos WHERE usuario_id = ? AND oculto = 0 AND retirado = 0 ORDER BY creado, id', [$i['usuario_id']])->fetchAll();
        $u = usuario();
        return ['isla' => ['nombre' => $i['nombre'], 'forma' => $i['forma'], 'cielo' => $i['cielo'], 'mia' => $u && (int) $u['id'] === (int) $i['usuario_id']], 'recursos' => array_map(function ($r) { return recurso($r, false); }, $f)];
    },

    /** Aviso de quien visita, con o sin cuenta, sobre una isla pública o uno de sus recursos. */
    'denuncia' => function () {
        $dir = texto('isla', 40); $rid = texto('recurso', 32); $motivo = texto('motivo', 20); $detalle = texto('detalle', 1000);
        if (!isset(MOTIVOS[$motivo])) throw new Fallo(422, 'motivo', 'Elige qué pasa.');
        if ($motivo === 'otro' && $detalle === '') throw new Fallo(422, 'detalle', 'Cuéntanos qué pasa.');
        $email = texto('email', 190) === '' ? '' : correo();
        freno('denuncia-ip', ip(), 5, 60);
        $i = q('SELECT i.usuario_id, i.nombre FROM cosmos_islas i JOIN cosmos_usuarios u ON u.id = i.usuario_id WHERE i.direccion = ? AND i.publica = 1 AND u.suspendida IS NULL', [$dir])->fetch();
        if (!$i) throw new Fallo(404, 'no-existe', 'Esa isla ya no es pública.');
        $titulo = '';
        if ($rid !== '') {
            $titulo = q('SELECT titulo FROM cosmos_recursos WHERE id = ? AND usuario_id = ? AND oculto = 0 AND retirado = 0', [$rid, $i['usuario_id']])->fetchColumn();
            if ($titulo === false) throw new Fallo(404, 'no-existe', 'Ese recurso ya no está a la vista.');
        }
        freno('denuncia-isla', $i['usuario_id'], 40, 1440);
        // Un correo a la administración por hora como mucho: las demás esperan en el panel.
        $avisar = !q('SELECT 1 FROM cosmos_denuncias WHERE cuando > ? LIMIT 1', [ahora(-3600)])->fetchColumn();
        q('INSERT INTO cosmos_denuncias (cuando, usuario_id, recurso_id, titulo, motivo, detalle, email) VALUES (?, ?, ?, ?, ?, ?, ?)', [ahora(), $i['usuario_id'], $rid === '' ? null : $rid, $titulo, $motivo, $detalle, $email]);
        if ($avisar) foreach (array_filter((array) ajuste('admins'), 'is_string') as $a) {
            try { enviar($a, 'Denuncia nueva en Sangar Cosmos', "Hola:\n\nHan denunciado contenido de la isla «{$i['nombre']}». Motivo: " . MOTIVOS[$motivo] . ".\n\nRevísalo aquí:\n\n" . rtrim(ajuste('url'), '/') . "/admin.html#denuncias\n"); }
            catch (Fallo $e) { /* la denuncia ya está guardada y sale en el panel */ }
        }
        return ['ok' => true];
    },

    'borrar-cuenta' => function () {
        $c = entrada()['clave'] ?? ''; $u = exigir_usuario(); freno('borrar', $u['id'], 8, 15);
        if (!is_string($c) || !password_verify($c, $u['clave'])) throw new Fallo(403, 'credenciales', 'La contraseña no es correcta.');
        borrar_cuenta($u['id']); anotar('borrada', null);
        galleta('', 1);
        return ['ok' => true];
    },

    'recursos' => function () {
        $u = exigir_usuario();
        $f = q('SELECT id, cliente, titulo, nota, grupo, enlace, recurso, imagen_id, creado, oculto, retirado FROM cosmos_recursos WHERE usuario_id = ? ORDER BY creado, id', [$u['id']])->fetchAll();
        return ['recursos' => array_map(function ($r) {
            return recurso($r, true);
        }, $f)];
    },

    /** Alta si no hay `id`, cambio si lo hay. Solo toca los campos que llegan. */
    'recurso' => function () {
        $d = entrada(); $u = exigir_usuario(); $uid = $u['id']; $c = campos($d); $id = texto('id', 32); $perdida = false;
        db()->beginTransaction();
        // La fila del usuario hace de cerrojo: dos altas a la vez no se saltan el máximo.
        q('SELECT id FROM cosmos_usuarios WHERE id = ? FOR UPDATE', [$uid]);
        if ($id === '') {
            $cli = preg_replace('/[^\w-]/', '', texto('client', 60));
            if ($cli === '' || !isset($c['titulo'])) throw new Fallo(422, 'titulo', 'Falta el título.');
            // Repetir un alta que se quedó sin respuesta no crea otra: `cliente` es único por usuario.
            $id = (string) q('SELECT id FROM cosmos_recursos WHERE usuario_id = ? AND cliente = ?', [$uid, $cli])->fetchColumn();
            if ($id === '') {
                if ((int) q('SELECT COUNT(*) FROM cosmos_recursos WHERE usuario_id = ?', [$uid])->fetchColumn() >= MAX_RECURSOS) throw new Fallo(409, 'lleno', 'Tu isla ya tiene ' . MAX_RECURSOS . ' recursos, el máximo por ahora.');
                $id = bin2hex(random_bytes(16)); $at = (int) ($d['at'] ?? 0); $hoy = (int) (microtime(true) * 1000);
                q("INSERT INTO cosmos_recursos (id, usuario_id, cliente, titulo, nota, enlace, creado) VALUES (?, ?, ?, ?, '', '', ?)", [$id, $uid, $cli, $c['titulo'], $at > 0 && $at < $hoy ? $at : $hoy]);
            }
        }
        $fila = preg_match('/^[0-9a-f]{32}$/', $id) ? q('SELECT imagen_id FROM cosmos_recursos WHERE id = ? AND usuario_id = ?', [$id, $uid])->fetch() : false;
        if (!$fila) throw new Fallo(404, 'no-existe', 'Ese recurso ya no está en tu isla.');
        if (array_key_exists('image', $d)) {
            $nueva = $d['image'] === '' ? null : imagen($d['image']);
            if ($nueva && strlen($nueva[1]) + (int) q('SELECT COALESCE(SUM(peso), 0) FROM cosmos_imagenes WHERE usuario_id = ? AND id <> ?', [$uid, (string) $fila['imagen_id']])->fetchColumn() > MAX_FOTOS) $nueva = null;
            if ($d['image'] !== '' && !$nueva) $perdida = true;
            else {
                $c['imagen_id'] = null;
                if ($nueva) { $c['imagen_id'] = bin2hex(random_bytes(16)); q('INSERT INTO cosmos_imagenes (id, usuario_id, tipo, datos, peso) VALUES (?, ?, ?, ?, ?)', [$c['imagen_id'], $uid, $nueva[0], $nueva[1], strlen($nueva[1])]); }
                if ($fila['imagen_id']) q('DELETE FROM cosmos_imagenes WHERE id = ? AND usuario_id = ?', [$fila['imagen_id'], $uid]);
            }
        }
        if ($c) q('UPDATE cosmos_recursos SET ' . implode(', ', array_map(function ($k) { return "$k = ?"; }, array_keys($c))) . ' WHERE id = ? AND usuario_id = ?', array_merge(array_values($c), [$id, $uid]));
        db()->commit();
        return ['id' => $id, 'imagenPerdida' => $perdida];
    },

    'recurso-borrar' => function () {
        entrada(); $u = exigir_usuario(); $id = texto('id', 32);
        $img = q('SELECT imagen_id FROM cosmos_recursos WHERE id = ? AND usuario_id = ?', [$id, $u['id']])->fetchColumn();
        q('DELETE FROM cosmos_recursos WHERE id = ? AND usuario_id = ?', [$id, $u['id']]);
        if ($img) q('DELETE FROM cosmos_imagenes WHERE id = ? AND usuario_id = ?', [$img, $u['id']]);
        return ['ok' => true]; // si ya no estaba, también vale
    },

    'imagen' => function () {
        $u = usuario(); $id = $_GET['id'] ?? '';
        // La tuya, o la de un recurso a la vista en una isla pública. Quien administra ve también las retiradas.
        $todo = $u && es_admin($u['email']) ? '' : ' AND r.retirado = 0 AND d.suspendida IS NULL';
        $i = q('SELECT m.tipo, m.datos FROM cosmos_imagenes m WHERE m.id = ? AND (m.usuario_id = ? OR EXISTS (SELECT 1 FROM cosmos_recursos r JOIN cosmos_islas s ON s.usuario_id = r.usuario_id JOIN cosmos_usuarios d ON d.id = r.usuario_id WHERE r.usuario_id = m.usuario_id AND r.imagen_id = m.id AND r.oculto = 0 AND s.publica = 1' . $todo . '))', [is_string($id) ? $id : '', $u ? $u['id'] : 0])->fetch();
        if (!$i) throw new Fallo(404, 'no-existe', 'Esa imagen no está.');
        header('Content-Type: ' . $i['tipo']); header("Content-Security-Policy: default-src 'none'"); echo $i['datos'];
        return null;
    },
] + require __DIR__ . '/admin.php';

ini_set('display_errors', '0');
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
try {
    $r = $_GET['r'] ?? '';
    if (!is_string($r) || !isset($rutas[$r])) throw new Fallo(404, 'ruta', 'Esa ruta no existe.');
    if (ajuste('db_name') === '') throw new Fallo(503, 'sin-config', 'Las cuentas aún no están configuradas en este servidor.');
    if (random_int(1, 20) === 1) limpiar();
    $d = $rutas[$r]();
    if ($d !== null) responder($d);
} catch (Throwable $e) {
    try { if (db()->inTransaction()) db()->rollBack(); } catch (Throwable $x) { /* sin base */ }
    if ($e instanceof Fallo) responder(['error' => $e->codigo, 'mensaje' => $e->getMessage()], $e->estado);
    elseif ($e instanceof PDOException && in_array($e->getCode(), ['42S02', '42S22'], true)) { error_log('Cosmos: ' . $e->getMessage()); responder(['error' => 'sin-esquema', 'mensaje' => 'La base de datos no está al día. Importa el archivo api/schema que falte.'], 503); }
    else { error_log('Cosmos: ' . $e->getMessage() . ' en ' . basename($e->getFile()) . ':' . $e->getLine()); responder(['error' => 'servidor', 'mensaje' => 'Algo ha fallado en el servidor. Prueba dentro de un rato.'], 500); }
}
