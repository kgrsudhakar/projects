CREATE SCHEMA IF NOT EXISTS basics;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

SELECT schema_name
FROM information_schema.schemata
order by schema_name;