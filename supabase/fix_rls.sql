-- Fix current_tenant_id() to read from the JWT's user_metadata
-- Run this in your Supabase SQL Editor

CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS uuid AS $$
  SELECT COALESCE(
    (auth.jwt()->>'tenant_id'),
    (auth.jwt()->'user_metadata'->>'tenant_id')
  )::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER;
