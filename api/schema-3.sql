-- Solo si ya tenías la base de antes del panel de administración (después de schema-2.sql).
-- Si instalas por primera vez, no lo necesitas: schema.sql ya lo trae.
ALTER TABLE cosmos_usuarios
  ADD COLUMN visto DATETIME NULL,
  ADD COLUMN suspendida DATETIME NULL;
ALTER TABLE cosmos_islas
  ADD COLUMN vetada TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE cosmos_recursos
  ADD COLUMN retirado TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE cosmos_imagenes
  ADD COLUMN peso INT UNSIGNED NOT NULL DEFAULT 0;
UPDATE cosmos_imagenes SET peso = LENGTH(datos);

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
