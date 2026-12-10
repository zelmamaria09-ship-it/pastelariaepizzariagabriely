ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS received_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.list_today_orders(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE cur text; res jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 THEN RETURN NULL; END IF;
  SELECT token_hash INTO cur FROM public.menu_admin WHERE id = 1;
  IF cur IS NULL OR cur <> encode(extensions.digest(p_token, 'sha256'), 'hex') THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'number', number, 'created_at', created_at, 'details', details,
    'received_at', received_at, 'sent_at', sent_at
  ) ORDER BY created_at DESC, number DESC), '[]'::jsonb)
  INTO res FROM public.orders;
  RETURN res;
END;
$$;
REVOKE ALL ON FUNCTION public.list_today_orders(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_today_orders(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_order_status(p_token text, p_order_id uuid, p_status text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE cur text;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 OR p_order_id IS NULL
     OR p_status IS NULL OR p_status NOT IN ('received', 'sent') THEN RETURN false; END IF;
  SELECT token_hash INTO cur FROM public.menu_admin WHERE id = 1 FOR SHARE;
  IF cur IS NULL OR cur <> encode(extensions.digest(p_token, 'sha256'), 'hex') THEN RETURN false; END IF;
  IF p_status = 'received' THEN
    UPDATE public.orders SET received_at = coalesce(received_at, now()) WHERE id = p_order_id;
  ELSE
    UPDATE public.orders SET sent_at = coalesce(sent_at, now()) WHERE id = p_order_id;
  END IF;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.update_order_status(text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_order_status(text, uuid, text) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.list_today_orders(text) IS 'Permanent shared order history; legacy name retained for compatibility. Requires validated administrative token.';
COMMENT ON FUNCTION public.update_order_status(text, uuid, text) IS 'Token-validated status update: received = Pedido Recebido; sent = Finalizado. Repeated calls preserve original timestamps.';