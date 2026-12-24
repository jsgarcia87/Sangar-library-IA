-- Sangar Cosmos: cuentas e islas. Importa este archivo una vez en phpMyAdmin.
-- Todo empieza por cosmos_, así que puede vivir en una base que ya uses para otra cosa.

CREATE TABLE IF NOT EXISTS cosmos_usuarios (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  clave VARCHAR(255) NOT NULL,
  verificado DATETIME NULL,
  creado DATETIME NOT NULL,
  visto DATETIME NULL,
  suspendida DATETIME NULL,
  UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_islas (
  usuario_id INT UNSIGNED NOT NULL PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL,
  forma VARCHAR(20) NOT NULL DEFAULT 'observatorio',
  cielo VARCHAR(20) NOT NULL DEFAULT 'noche',
  publica TINYINT(1) NOT NULL DEFAULT 0,
  direccion VARCHAR(40) CHARACTER SET ascii NULL,
  vetada TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY direccion (direccion),
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_imagenes (
  id CHAR(32) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  datos MEDIUMBLOB NOT NULL,
  peso INT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_recursos (
  id CHAR(32) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  cliente VARCHAR(60) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  titulo VARCHAR(140) NOT NULL,
  nota MEDIUMTEXT NOT NULL,
  grupo VARCHAR(60) NOT NULL DEFAULT '',
  enlace TEXT NOT NULL,
  recurso VARCHAR(120) NOT NULL DEFAULT '',
  imagen_id CHAR(32) CHARACTER SET ascii NULL,
  creado BIGINT UNSIGNED NOT NULL,
  oculto TINYINT(1) NOT NULL DEFAULT 0,
  retirado TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY alta (usuario_id, cliente),
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- De las sesiones y los enlaces de correo solo se guarda el hash: quien lea la base no puede entrar.
CREATE TABLE IF NOT EXISTS cosmos_sesiones (
  hash CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  caduca DATETIME NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_enlaces (
  hash CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  uso VARCHAR(10) NOT NULL,
  caduca DATETIME NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_intentos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  llave CHAR(64) CHARACTER SET ascii NOT NULL,
  cuando DATETIME NOT NULL,
  KEY llave (llave, cuando)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cosmos_ajustes (
  clave VARCHAR(40) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  valor VARCHAR(190) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quién hizo qué. Sin IP ni correos: al borrar una cuenta sus líneas se quedan sin nombre.
CREATE TABLE IF NOT EXISTS cosmos_actividad (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cuando DATETIME NOT NULL,
  que VARCHAR(20) CHARACTER SET ascii NOT NULL,
  usuario_id INT UNSIGNED NULL,
  autor_id INT UNSIGNED NULL,
  detalle VARCHAR(190) NOT NULL DEFAULT '',
  KEY cuando (cuando),
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE SET NULL,
  FOREIGN KEY (autor_id) REFERENCES cosmos_usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Avisos de quien visita una isla pública. `usuario_id` es el dueño de la isla; de quien avisa solo queda el correo, si lo dio.
CREATE TABLE IF NOT EXISTS cosmos_denuncias (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cuando DATETIME NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  recurso_id CHAR(32) CHARACTER SET ascii NULL,
  titulo VARCHAR(140) NOT NULL DEFAULT '',
  motivo VARCHAR(20) CHARACTER SET ascii NOT NULL,
  detalle VARCHAR(1000) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL DEFAULT '',
  resuelta DATETIME NULL,
  decision VARCHAR(20) CHARACTER SET ascii NOT NULL DEFAULT '',
  KEY resuelta (resuelta, id),
  FOREIGN KEY (usuario_id) REFERENCES cosmos_usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
