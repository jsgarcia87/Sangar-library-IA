<?php
/** Cosmos: política de privacidad. Los datos de quien responde salen de api/config.php; titular y contacto, también del panel. */
require __DIR__ . '/api/lib.php';
header('Content-Type: text/html; charset=utf-8'); header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");

function dato($k) { try { return trim(in_array($k, ['titular', 'contacto'], true) ? ajuste_vivo($k) : (string) ajuste($k)); } catch (Throwable $e) { return ''; } }
function h($t) { return htmlspecialchars($t, ENT_QUOTES, 'UTF-8'); }
$lista = false; try { $lista = privacidad_lista(); } catch (Throwable $e) { /* sin config.php */ }
$titular = dato('titular'); $contacto = $lista ? dato('contacto') : ''; $extra = array_filter([dato('nif') === '' ? '' : 'NIF ' . dato('nif'), dato('domicilio')]);
$correo = $contacto === '' ? '<strong>[falta el correo de contacto]</strong>' : '<a href="mailto:' . h($contacto) . '">' . h($contacto) . '</a>';
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <?php if (!$lista) echo '<meta name="robots" content="noindex">', "\n"; ?>
  <meta name="theme-color" content="#1b1440">
  <title>Privacidad · Sangar Cosmos</title>
  <link rel="icon" type="image/svg+xml" href="public/assets/logos/sangar-s-negro.svg">
  <link rel="stylesheet" href="cosmos.css">
  <link rel="stylesheet" href="admin.css">
</head>
<body class="admin">
  <header class="top"><a class="mark" href="cosmos.html" title="Volver al Cosmos"><img src="public/assets/logos/sangar-s-blanco.svg" alt="Volver al Cosmos" width="30" height="30"></a></header>
  <main class="view prose">
    <h1>Política de privacidad</h1>
    <?php if (!$lista) echo '<p class="bad" role="alert">Borrador: faltan quién responde de los datos y su correo. Se ponen en el panel, en «Registro».</p>'; ?>
    <p class="dim">Última actualización: 24 de diciembre de 2026</p>
    <p>Sangar Cosmos es un servicio gratuito para guardar enlaces, notas e imágenes en una isla propia. Aquí explicamos qué datos usamos, para qué y cómo puedes borrarlos. No los vendemos, no ponemos publicidad y no usamos herramientas de seguimiento.</p>

    <h2>Quién responde de tus datos</h2>
    <p><?= $titular === '' ? '<strong>[falta el titular]</strong>' : h($titular) ?><?= $extra ? ', ' . h(implode(', ', $extra)) : '' ?>. Escríbenos a <?= $correo ?>.</p>

    <h2>Qué guardamos</h2>
    <h3>Tu cuenta</h3>
    <p>Tu correo, el nombre y el aspecto de tu isla, cuándo la creaste y cuándo entraste por última vez. De la contraseña solo guardamos un resumen cifrado del que no se puede sacar la original.</p>
    <h3>Lo que pones en tu isla</h3>
    <p>Los títulos, notas, grupos, enlaces e imágenes que añades. Tu isla es privada mientras no la publiques. Si la publicas, cualquiera que tenga su dirección verá su nombre y sus recursos, salvo los marcados «Solo para mí». Tu correo no se enseña nunca.</p>
    <p>El panel de administración no muestra tus recursos privados, solo cuántos hay. Están en nuestra base de datos sin cifrar, así que técnicamente podríamos acceder a ellos. Solo lo haremos si hace falta para arreglar un fallo, por seguridad o porque nos obligue la ley.</p>
    <h3>Seguridad</h3>
    <p>Un registro de lo que pasa con cada cuenta (alta, entradas, cambio de contraseña, publicar la isla), sin dirección IP. Para frenar a quien prueba contraseñas usamos también tu IP, convertida en una huella y nunca tal cual. Además, el servidor donde está la web puede guardar sus propios registros de acceso, con la IP.</p>
    <h3>Denuncias</h3>
    <p>Si denuncias un contenido, guardamos el motivo, lo que nos cuentes y tu correo, si lo dejas. Lo usamos para revisarlo y decirte qué hemos decidido. Quien tiene la isla no sabe quién la ha denunciado.</p>

    <h2>Para qué y con qué base legal</h2>
    <p>Usamos los datos de tu cuenta y de tu isla para darte el servicio que nos pides al registrarte (artículo 6.1.b del RGPD). El registro de seguridad y los límites de intentos se basan en nuestro interés legítimo en proteger el servicio (artículo 6.1.f). Las denuncias las tratamos por ese mismo interés y para cumplir la ley (artículo 6.1.c). Sin correo y contraseña no podemos crearte la cuenta. No tomamos decisiones automáticas sobre ti.</p>

    <h2>Cuánto tiempo</h2>
    <p>Los datos de tu cuenta y de tu isla, hasta que los borres. El registro de actividad, 180 días. Las huellas de IP, unas 24 horas. Las denuncias, 180 días después de resolverlas. Si no confirmas tu correo, podemos borrar la cuenta.</p>
    <p>Al borrar tu cuenta se eliminan en el acto tu correo, tu isla, tus recursos y tus imágenes. En el registro de actividad quedan las líneas sin tu nombre hasta que caducan. Puede quedar una copia en las copias de seguridad del servidor hasta que se renueven.</p>

    <h2>Quién más los ve</h2>
    <p>La empresa que aloja la web y la base de datos y envía los correos<?= dato('hosting') === '' ? '' : ', ' . h(dato('hosting')) ?>, que actúa por encargo nuestro. Nadie más, salvo que lo exija la ley o un juez.</p>

    <h2>Cookies y almacenamiento</h2>
    <p>Usamos una sola cookie, <code>cosmos_sid</code>, que mantiene tu sesión abierta 30 días. Es imprescindible para el servicio y por eso no pedimos permiso. Tu navegador guarda además una copia de tus recursos para que la isla cargue rápido; se borra al salir de tu cuenta. Si usas la isla sin cuenta, lo que guardas vive solo en tu navegador.</p>

    <h2>Tus derechos</h2>
    <p>Puedes ver y corregir tus datos en tu isla, llevártelos con «Descargar copia» y borrarlos con «Mi isla», «Borrar cuenta». También puedes pedirnos por correo acceder a tus datos, corregirlos, borrarlos, recibirlos en un archivo, limitar su uso u oponerte a él: <?= $correo ?>. Si crees que no lo hacemos bien, puedes reclamar ante la <a href="https://www.aepd.es" rel="noopener">Agencia Española de Protección de Datos</a>.</p>

    <h2>Edad mínima</h2>
    <p>Para crear una cuenta necesitas tener 14 años o más.</p>

    <h2>Cambios</h2>
    <p>Si cambiamos algo importante, te avisaremos por correo antes de que se aplique.</p>
  </main>
</body>
</html>
