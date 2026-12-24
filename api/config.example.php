<?php
/**
 * Copia este archivo como config.php y rellénalo. config.php no se sube a GitHub (.gitignore).
 */
return [
    // Datos de MySQL, los que te da el panel del hosting.
    'db_host' => 'localhost',
    'db_name' => '',
    'db_user' => '',
    'db_pass' => '',

    // Dirección pública de la página, sin barra final. Los enlaces de los correos salen de aquí.
    'url' => 'https://ejemplo.com/cosmos',

    // Quién firma los correos. Usa una cuenta que exista en tu dominio o acabarán en spam.
    'correo_de' => 'hola@ejemplo.com',

    // Correos de quien administra. Con su cuenta de siempre entran en admin.html.
    'admins' => [],

    // Estos dos son el punto de partida: lo que cambies en el panel manda sobre ellos.
    // 'invitacion' pide el código de abajo, 'abierto' deja entrar a cualquiera, 'cerrado' no admite altas.
    'registro' => 'invitacion',
    'codigo_invitacion' => '',

    // Solo para pruebas: escribe los correos en este archivo en vez de enviarlos.
    'correo_archivo' => '',
];
