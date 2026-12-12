CREATE OR REPLACE FUNCTION public.delete_order(p_token text, p_order_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $$
DECLARE cur text; n int;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 OR p_order_id IS NULL THEN RETURN false; END IF;
  SELECT token_hash INTO cur FROM public.menu_admin WHERE id = 1 FOR SHARE;
  IF cur IS NULL OR cur <> encode(extensions.digest(p_token, 'sha256'), 'hex') THEN RETURN false; END IF;
  DELETE FROM public.orders WHERE id = p_order_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_order(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_order(text, uuid) TO anon, authenticated, service_role;