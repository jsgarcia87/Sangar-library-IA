<?php
/**
 * Cosmos: rutas del panel (admin.html). index.php las suma a las suyas.
 * Quien administra ve cuentas, cifras y lo que cada isla enseña en público. De lo privado, solo cuánto hay.
 */
if (!function_exists('exigir_admin')) { http_response_code(404); exit; }

const POR_PAGINA = 25;

function pagina() { return max(1, min(10000, (int) (is_string($_GET['p'] ?? null) ? $_GET['p'] : 1))); }
function corte() { return ' LIMIT ' . POR_PAGINA . ' OFFSET ' . (pagina() - 1) * POR_PAGINA; }
function iso($f) { return $f ? str_replace(' ', 'T', $f) . 'Z' : null; }
function filtro($k) { return is_string($_GET[$k] ?? null) ? $_GET[$k] : ''; }
function parecido() { return '%' . addcslashes(texto('b', 100, $_GET), '%_\\') . '%'; }
function cuenta_de($sql, array $v = []) { return (int) q($sql, $v)->fetchColumn(); }

const A_LA_VISTA = 'r.oculto = 0 AND i.publica = 1';

function fila_usuario($u)
{
    return [
        'id' => (int) $u['id'], 'email' => $u['email'], 'admin' => es_admin($u['email']), 'alta' => iso($u['creado']), 'visto' => iso($u['visto']),
        'estado' => $u['suspendida'] ? 'suspendida' : ($u['verificado'] ? 'activa' : 'sin-confirmar'),
        'isla' => ['nombre' => $u['nombre'], 'publica' => (bool) $u['publica'], 'direccion' => (string) $u['direccion'], 'vetada' => (bool) $u['vetada']],
        'recursos' => (int) $u['recursos'], 'peso' => (int) $u['peso'],
    ];
}

/** Lo que se le cuenta a quien denunció, si dejó su correo. */
const DECISIONES = [
    'retirar' => 'Hemos retirado ese contenido de la isla pública.',
    'vetar' => 'Hemos cerrado esa isla a las visitas.',
    'descartar' => 'No hemos visto motivo para retirarlo. Si crees que nos equivocamos, responde a este correo con más detalles.',
    'hecho' => 'Ese contenido ya no está a la vista.',
];

const USUARIOS = 'SELECT u.id, u.email, u.creado, u.visto, u.verificado, u.suspendida, i.nombre, i.publica, i.direccion, i.vetada,
    (SELECT COUNT(*) FROM cosmos_recursos r WHERE r.usuario_id = u.id) recursos, (SELECT COALESCE(SUM(m.peso), 0) FROM cosmos_imagenes m WHERE m.usuario_id = u.id) peso
    FROM cosmos_usuarios u JOIN cosmos_islas i ON i.usuario_id = u.id';

function actividad($donde, array $v, $corte)
{
    $f = q("SELECT a.id, a.cuando, a.que, a.detalle, a.usuario_id, u.email, w.email autor FROM cosmos_actividad a LEFT JOIN cosmos_usuarios u ON u.id = a.usuario_id LEFT JOIN cosmos_usuarios w ON w.id = a.autor_id WHERE $donde ORDER BY a.id DESC" . $corte, $v)->fetchAll();
    return array_map(function ($a) { return ['cuando' => iso($a['cuando']), 'que' => $a['que'], 'detalle' => $a['detalle'], 'id' => $a['usuario_id'] === null ? null : (int) $a['usuario_id'], 'email' => $a['email'], 'autor' => $a['autor']]; }, $f);
}

return [
    'admin-resumen' => function () {
        exigir_admin(); $mes = ahora(-30 * 86400); $semana = ahora(-7 * 86400);
        $url = (string) ajuste('url'); $codigo = ajuste_vivo('codigo_invitacion'); $modo = modo_registro();
        return [
            'cuentas' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios'),
            'nuevas' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios WHERE creado > ?', [$mes]),
            'activas' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios WHERE visto > ?', [$mes]),
            'sinConfirmar' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios WHERE verificado IS NULL AND suspendida IS NULL'),
            'olvidadas' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios WHERE verificado IS NULL AND suspendida IS NULL AND creado < ?', [$semana]),
            'suspendidas' => cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios WHERE suspendida IS NOT NULL'),
            'publicas' => cuenta_de('SELECT COUNT(*) FROM cosmos_islas WHERE publica = 1'),
            'recursos' => cuenta_de('SELECT COUNT(*) FROM cosmos_recursos'),
            'visibles' => cuenta_de('SELECT COUNT(*) FROM cosmos_recursos r JOIN cosmos_islas i ON i.usuario_id = r.usuario_id WHERE ' . A_LA_VISTA . ' AND r.retirado = 0'),
            'retirados' => cuenta_de('SELECT COUNT(*) FROM cosmos_recursos WHERE retirado = 1'),
            'peso' => cuenta_de('SELECT COALESCE(SUM(peso), 0) FROM cosmos_imagenes'),
            'denuncias' => cuenta_de('SELECT COUNT(*) FROM cosmos_denuncias WHERE resuelta IS NULL'),
            'sitio' => [
                'registro' => $modo, 'privacidad' => privacidad_lista(), 'codigoCorto' => $modo === 'invitacion' && mb_strlen($codigo) < 8,
                'https' => stripos($url, 'https://') === 0, 'dominio' => parse_url($url, PHP_URL_HOST) === preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''),
                'fotos' => function_exists('imagecreatefromstring'), 'correoReal' => (string) ajuste('correo_archivo') === '', 'php' => PHP_VERSION,
            ],
            'actividad' => actividad('1 = 1', [], ' LIMIT 8'),
        ];
    },

    'admin-usuarios' => function () {
        exigir_admin(); $b = parecido();
        $estados = ['activas' => 'u.verificado IS NOT NULL AND u.suspendida IS NULL', 'sin-confirmar' => 'u.verificado IS NULL AND u.suspendida IS NULL', 'suspendidas' => 'u.suspendida IS NOT NULL', 'publicas' => 'i.publica = 1'];
        $orden = ['alta' => 'u.creado DESC', 'visto' => 'u.visto DESC', 'recursos' => 'recursos DESC', 'peso' => 'peso DESC'];
        $d = ' WHERE (u.email LIKE ? OR i.nombre LIKE ?) AND ' . ($estados[filtro('estado')] ?? '1 = 1');
        $total = cuenta_de('SELECT COUNT(*) FROM cosmos_usuarios u JOIN cosmos_islas i ON i.usuario_id = u.id' . $d, [$b, $b]);
        return ['total' => $total, 'porPagina' => POR_PAGINA, 'usuarios' => array_map('fila_usuario', q(USUARIOS . $d . ' ORDER BY ' . ($orden[filtro('orden')] ?? $orden['alta']) . ', u.id DESC' . corte(), [$b, $b])->fetchAll())];
    },

    'admin-usuario' => function () {
        exigir_admin(); $id = (int) filtro('id');
        $u = q(USUARIOS . ' WHERE u.id = ?', [$id])->fetch();
        if (!$u) throw new Fallo(404, 'no-existe', 'Esa cuenta ya no existe.');
        return ['usuario' => fila_usuario($u) + [
            'ocultos' => cuenta_de('SELECT COUNT(*) FROM cosmos_recursos WHERE usuario_id = ? AND oculto = 1', [$id]),
            'retirados' => cuenta_de('SELECT COUNT(*) FROM cosmos_recursos WHERE usuario_id = ? AND retirado = 1', [$id]),
            'sesiones' => cuenta_de('SELECT COUNT(*) FROM cosmos_sesiones WHERE usuario_id = ? AND caduca > ?', [$id, ahora()]),
        ], 'actividad' => actividad('a.usuario_id = ?', [$id], ' LIMIT 12')];
    },

    'admin-cuenta' => function () {
        $d = entrada(); $yo = exigir_admin(); $id = (int) ($d['id'] ?? 0); $que = $d['accion'] ?? '';
        $u = q('SELECT id, email, verificado, suspendida FROM cosmos_usuarios WHERE id = ?', [$id])->fetch();
        if (!$u) throw new Fallo(404, 'no-existe', 'Esa cuenta ya no existe.');
        // Ni a sí mismo ni a otra persona que administre: para eso está config.php.
        if (es_admin($u['email']) && $que !== 'sesiones') throw new Fallo(403, 'admin', 'Las cuentas de administración no se tocan desde aquí. Quítala antes de «admins» en config.php.');
        $hechos = [
            'suspender' => function () use ($id) { q('UPDATE cosmos_usuarios SET suspendida = COALESCE(suspendida, ?) WHERE id = ?', [ahora(), $id]); q('DELETE FROM cosmos_sesiones WHERE usuario_id = ?', [$id]); },
            'reactivar' => function () use ($id) { q('UPDATE cosmos_usuarios SET suspendida = NULL WHERE id = ?', [$id]); },
            'sesiones' => function () use ($id) { q('DELETE FROM cosmos_sesiones WHERE usuario_id = ?', [$id]); },
            'vetar' => function () use ($id) { q('UPDATE cosmos_islas SET vetada = 1, publica = 0 WHERE usuario_id = ?', [$id]); },
            'permitir' => function () use ($id) { q('UPDATE cosmos_islas SET vetada = 0 WHERE usuario_id = ?', [$id]); },
            'confirmar' => function () use ($id) { q('UPDATE cosmos_usuarios SET verificado = COALESCE(verificado, ?) WHERE id = ?', [ahora(), $id]); },
            'reenviar' => function () use ($id, $u) {
                if ($u['verificado']) throw new Fallo(409, 'datos', 'Esa cuenta ya está confirmada.');
                freno('correo', $u['email'], 4, 60); correo_alta($id, $u['email']);
            },
            'borrar' => function () use ($id, $yo, $d) {
                freno('borrar', $yo['id'], 8, 15);
                if (!is_string($d['clave'] ?? null) || !password_verify($d['clave'], $yo['clave'])) throw new Fallo(403, 'credenciales', 'La contraseña no es correcta.');
                borrar_cuenta($id);
            },
        ];
        if (!is_string($que) || !isset($hechos[$que])) throw new Fallo(422, 'datos', 'Esa acción no existe.');
        db()->beginTransaction(); $hechos[$que](); anotar('admin-' . $que, $que === 'borrar' ? null : $id, $yo['id']); db()->commit();
        return ['ok' => true];
    },

    /** Solo lo que está a la vista en islas públicas, incluido lo retirado. */
    'admin-contenido' => function () {
        exigir_admin(); $b = parecido(); $v = [$b, $b, $b, $b];
        $d = ' FROM cosmos_recursos r JOIN cosmos_islas i ON i.usuario_id = r.usuario_id JOIN cosmos_usuarios u ON u.id = r.usuario_id WHERE ' . A_LA_VISTA . ' AND (r.titulo LIKE ? OR r.nota LIKE ? OR r.enlace LIKE ? OR i.nombre LIKE ?)';
        if (filtro('estado') === 'retirados') $d .= ' AND r.retirado = 1'; elseif (filtro('estado') === 'visibles') $d .= ' AND r.retirado = 0';
        if ($id = (int) filtro('id')) { $d .= ' AND r.usuario_id = ?'; $v[] = $id; }
        $f = q('SELECT r.id, r.titulo, r.nota, r.grupo, r.enlace, r.imagen_id, r.creado, r.retirado, r.usuario_id, i.nombre, i.direccion, u.email' . $d . ' ORDER BY r.creado DESC, r.id' . corte(), $v)->fetchAll();
        return ['total' => cuenta_de('SELECT COUNT(*)' . $d, $v), 'porPagina' => POR_PAGINA, 'recursos' => array_map(function ($r) {
            return ['id' => $r['id'], 'titulo' => $r['titulo'], 'nota' => $r['nota'], 'grupo' => $r['grupo'], 'enlace' => $r['enlace'], 'imagen' => $r['imagen_id'] ?: '', 'creado' => (int) $r['creado'], 'retirado' => (bool) $r['retirado'], 'usuario' => (int) $r['usuario_id'], 'email' => $r['email'], 'isla' => $r['nombre'], 'direccion' => (string) $r['direccion']];
        }, $f)];
    },

    'admin-recurso' => function () {
        $d = entrada(); $yo = exigir_admin(); $si = ($d['retirado'] ?? null) === true;
        // Un recurso privado responde igual que uno que no existe.
        $r = q('SELECT r.id, r.titulo, r.usuario_id FROM cosmos_recursos r JOIN cosmos_islas i ON i.usuario_id = r.usuario_id WHERE r.id = ? AND ' . A_LA_VISTA, [texto('id', 32)])->fetch();
        if (!$r) throw new Fallo(404, 'no-existe', 'Ese recurso ya no está a la vista.');
        if (q('UPDATE cosmos_recursos SET retirado = ? WHERE id = ?', [$si ? 1 : 0, $r['id']])->rowCount()) anotar($si ? 'admin-retirar' : 'admin-reponer', $r['usuario_id'], $yo['id'], $r['titulo']);
        return ['ok' => true];
    },

    'admin-denuncias' => function () {
        exigir_admin(); $d = ' FROM cosmos_denuncias n JOIN cosmos_islas i ON i.usuario_id = n.usuario_id JOIN cosmos_usuarios u ON u.id = n.usuario_id LEFT JOIN cosmos_recursos r ON r.id = n.recurso_id AND r.usuario_id = n.usuario_id WHERE ' . (filtro('estado') === 'resueltas' ? 'n.resuelta IS NOT NULL ORDER BY n.resuelta DESC, n.id DESC' : 'n.resuelta IS NULL ORDER BY n.id');
        $f = q('SELECT n.*, i.nombre, i.publica, i.direccion, u.email duenio, u.suspendida, r.id vivo, r.nota, r.enlace, r.imagen_id, r.oculto, r.retirado' . $d . corte())->fetchAll();
        return ['total' => cuenta_de('SELECT COUNT(*)' . $d), 'porPagina' => POR_PAGINA, 'denuncias' => array_map(function ($n) {
            // Lo que su dueño ha vuelto privado no se enseña, aunque alguien lo denunciara antes.
            $abierta = $n['publica'] && !$n['suspendida']; $ver = $abierta && $n['vivo'] && !$n['oculto'];
            return ['id' => (int) $n['id'], 'cuando' => iso($n['cuando']), 'motivo' => $n['motivo'], 'detalle' => $n['detalle'], 'email' => $n['email'], 'resuelta' => iso($n['resuelta']), 'decision' => $n['decision'],
                'usuario' => (int) $n['usuario_id'], 'admin' => es_admin($n['duenio']), 'isla' => $n['nombre'], 'direccion' => (string) $n['direccion'], 'publica' => $abierta,
                'recurso' => $n['recurso_id'] === null ? null : ['titulo' => $n['titulo'], 'visible' => $ver && !$n['retirado'], 'nota' => $ver ? $n['nota'] : '', 'enlace' => $ver ? $n['enlace'] : '', 'imagen' => $ver ? (string) $n['imagen_id'] : '']];
        }, $f)];
    },

    /** Resuelve una denuncia. Retirar o cerrar resuelve también las demás que pedían lo mismo. */
    'admin-denuncia' => function () {
        $d = entrada(); $yo = exigir_admin(); $que = $d['decision'] ?? '';
        if (!is_string($que) || !isset(DECISIONES[$que])) throw new Fallo(422, 'datos', 'Esa decisión no existe.');
        db()->beginTransaction();
        $n = q('SELECT n.id, n.usuario_id, n.recurso_id, n.titulo, u.email FROM cosmos_denuncias n JOIN cosmos_usuarios u ON u.id = n.usuario_id WHERE n.id = ? AND n.resuelta IS NULL FOR UPDATE', [(int) ($d['id'] ?? 0)])->fetch();
        if (!$n) throw new Fallo(404, 'no-existe', 'Esa denuncia ya está resuelta.');
        $uid = (int) $n['usuario_id']; $cuales = 'id = ?'; $v = [$n['id']];
        if ($que === 'retirar') {
            if (!$n['recurso_id'] || !q('SELECT r.id FROM cosmos_recursos r JOIN cosmos_islas i ON i.usuario_id = r.usuario_id WHERE r.id = ? AND r.usuario_id = ? AND ' . A_LA_VISTA, [$n['recurso_id'], $uid])->fetchColumn()) throw new Fallo(409, 'no-existe', 'Ese recurso ya no está a la vista.');
            if (q('UPDATE cosmos_recursos SET retirado = 1 WHERE id = ?', [$n['recurso_id']])->rowCount()) anotar('admin-retirar', $uid, $yo['id'], $n['titulo']);
            $cuales = 'recurso_id = ? AND resuelta IS NULL'; $v = [$n['recurso_id']];
        } elseif ($que === 'vetar') {
            if (es_admin($n['email'])) throw new Fallo(403, 'admin', 'Las cuentas de administración no se tocan desde aquí. Quítala antes de «admins» en config.php.');
            q('UPDATE cosmos_islas SET vetada = 1, publica = 0 WHERE usuario_id = ?', [$uid]); anotar('admin-vetar', $uid, $yo['id']);
            $cuales = 'usuario_id = ? AND resuelta IS NULL'; $v = [$uid];
        }
        $avisos = q("SELECT DISTINCT email FROM cosmos_denuncias WHERE $cuales AND email <> ''", $v)->fetchAll(PDO::FETCH_COLUMN);
        $num = q("UPDATE cosmos_denuncias SET resuelta = ?, decision = ? WHERE $cuales", array_merge([ahora(), $que], $v))->rowCount();
        anotar('admin-denuncia', $uid, $yo['id'], $que); db()->commit();
        $sin = 0;
        foreach ($avisos as $e) {
            try { enviar($e, 'Hemos revisado tu denuncia en Sangar Cosmos', "Hola:\n\nNos avisaste de algo" . ($n['titulo'] !== '' && $que !== 'vetar' ? " en Sangar Cosmos: «{$n['titulo']}»" : ' en Sangar Cosmos') . ". Lo hemos revisado.\n\n" . DECISIONES[$que] . "\n\nGracias por avisar.\n"); }
            catch (Fallo $x) { $sin++; }
        }
        return ['resueltas' => $num, 'avisadas' => count($avisos) - $sin, 'sinCorreo' => $sin];
    },

    'admin-registro' => function () {
        $yo = exigir_admin();
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
            $modo = texto('modo', 20); $codigo = texto('codigo', 100); $titular = texto('titular', 120); $contacto = texto('contacto', 190);
            if (!in_array($modo, ['invitacion', 'abierto', 'cerrado'], true)) throw new Fallo(422, 'datos', 'Elige cómo se entra.');
            if ($contacto !== '' && !filter_var($contacto, FILTER_VALIDATE_EMAIL)) throw new Fallo(422, 'contacto', 'Ese correo de contacto no parece válido.');
            // Sin responsable no se abre a cualquiera: lo pide la política de privacidad.
            if ($modo === 'abierto' && ($titular === '' || $contacto === '')) throw new Fallo(422, 'privacidad', 'Pon quién responde de los datos y un correo de contacto: salen en la política de privacidad.');
            if ($modo === 'invitacion' && mb_strlen($codigo) < 8) throw new Fallo(422, 'invitacion', 'El código necesita al menos 8 caracteres.');
            $antes = [modo_registro(), ajuste_vivo('codigo_invitacion')];
            foreach (['registro' => $modo] + ($modo === 'abierto' ? ['titular' => $titular, 'contacto' => $contacto] : []) + ($modo === 'invitacion' ? ['codigo_invitacion' => $codigo] : []) as $k => $v) q('INSERT INTO cosmos_ajustes (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)', [$k, $v]);
            if ($antes[0] !== $modo) anotar('admin-registro', null, $yo['id'], $modo);
            elseif ($modo === 'invitacion' && $antes[1] !== $codigo) anotar('admin-codigo', null, $yo['id']);
        }
        return ['modo' => modo_registro(), 'codigo' => ajuste_vivo('codigo_invitacion'), 'titular' => ajuste_vivo('titular'), 'contacto' => ajuste_vivo('contacto')];
    },

    'admin-actividad' => function () {
        exigir_admin(); $d = filtro('de') === 'admin' ? 'a.autor_id IS NOT NULL' : '1 = 1';
        return ['total' => cuenta_de("SELECT COUNT(*) FROM cosmos_actividad a WHERE $d"), 'porPagina' => POR_PAGINA, 'actividad' => actividad($d, [], corte())];
    },

    'admin-correo' => function () {
        entrada(); $yo = exigir_admin(); freno('correo-prueba', $yo['id'], 5, 60);
        enviar($yo['email'], 'Prueba de correo de Sangar Cosmos', "Hola:\n\nSi lees esto, los correos de tu Cosmos salen bien. Mira que no haya caído en spam.\n");
        return ['email' => $yo['email']];
    },
];
