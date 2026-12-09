CREATE OR REPLACE FUNCTION public.list_today_orders(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE cur text; res jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 THEN RETURN NULL; END IF;
  SELECT token_hash INTO cur FROM menu_admin WHERE id = 1;
  IF cur IS NULL OR cur <> encode(digest(p_token,'sha256'),'hex') THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('number', number, 'created_at', created_at, 'details', details) ORDER BY created_at DESC), '[]'::jsonb)
    INTO res FROM orders
   WHERE (created_at AT TIME ZONE 'America/Cuiaba')::date = (now() AT TIME ZONE 'America/Cuiaba')::date;
  RETURN res;
END $$;
REVOKE ALL ON FUNCTION public.list_today_orders(text) FROM public;
GRANT EXECUTE ON FUNCTION public.list_today_orders(text) TO anon, authenticated, service_role;