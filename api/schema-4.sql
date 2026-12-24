-- Solo si ya tenías la base de antes de las denuncias (después de schema-3.sql).
-- Si instalas por primera vez, no lo necesitas: schema.sql ya lo trae.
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
