-- Solo si importaste schema.sql ANTES de que existieran las islas públicas.
-- Si instalas por primera vez, no lo necesitas: schema.sql ya lo trae.
ALTER TABLE cosmos_islas
  ADD COLUMN publica TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN direccion VARCHAR(40) CHARACTER SET ascii NULL,
  ADD UNIQUE KEY direccion (direccion);
ALTER TABLE cosmos_recursos
  ADD COLUMN oculto TINYINT(1) NOT NULL DEFAULT 0;
