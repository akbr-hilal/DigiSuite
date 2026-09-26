-- Inisialisasi Schema PostgreSQL untuk DigiSuite Platform
CREATE SCHEMA IF NOT EXISTS iam;
CREATE SCHEMA IF NOT EXISTS tenant;
CREATE SCHEMA IF NOT EXISTS module;

-- Set default search path
SET search_path TO public, iam, tenant, module;
