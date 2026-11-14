CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE TABLE public.menu_state (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.menu_state TO anon, authenticated;
GRANT ALL ON public.menu_state TO service_role;
ALTER TABLE public.menu_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "menu publico" ON public.menu_state FOR SELECT TO anon, authenticated USING (true);
CREATE TABLE public.menu_admin (id int PRIMARY KEY DEFAULT 1 CHECK (id = 1), token_hash text NOT NULL);
GRANT ALL ON public.menu_admin TO service_role;
ALTER TABLE public.menu_admin ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.save_menu(p_token text, p_data jsonb, p_new_token text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE cur text;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 OR p_data IS NULL OR jsonb_typeof(p_data->'items') <> 'array' THEN RETURN false; END IF;
  SELECT token_hash INTO cur FROM menu_admin WHERE id = 1 FOR UPDATE;
  IF cur IS NULL THEN
    INSERT INTO menu_admin(id, token_hash) VALUES (1, encode(digest(p_token,'sha256'),'hex'));
  ELSIF cur <> encode(digest(p_token,'sha256'),'hex') THEN
    RETURN false;
  END IF;
  IF p_new_token IS NOT NULL AND length(p_new_token) >= 32 THEN
    UPDATE menu_admin SET token_hash = encode(digest(p_new_token,'sha256'),'hex') WHERE id = 1;
  END IF;
  INSERT INTO menu_state(id, data, updated_at) VALUES (1, p_data, now())
  ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now();
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.save_menu(text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_menu(text, jsonb, text) TO anon, authenticated;