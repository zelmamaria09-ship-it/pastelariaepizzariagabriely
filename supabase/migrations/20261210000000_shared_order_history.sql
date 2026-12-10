-- Histórico administrativo compartilhado entre computadores e celulares.
-- Os pedidos já são inseridos em public.orders pela função create_order.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS received_at timestamptz,
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;

-- Mantém o nome da RPC já utilizada pelo painel, mas agora retorna todo o histórico.
CREATE OR REPLACE FUNCTION public.list_today_orders(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  cur text;
  res jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 THEN
    RETURN NULL;
  END IF;

  SELECT token_hash INTO cur FROM public.menu_admin WHERE id = 1;
  IF cur IS NULL OR cur <> encode(digest(p_token, 'sha256'), 'hex') THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'number', number,
        'created_at', created_at,
        'details', details,
        'received_at', received_at,
        'sent_at', sent_at
      )
      ORDER BY created_at DESC
    ),
    '[]'::jsonb
  )
  INTO res
  FROM public.orders;

  RETURN res;
END;
$$;

REVOKE ALL ON FUNCTION public.list_today_orders(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_today_orders(text) TO anon, authenticated, service_role;

-- Atualiza os marcadores no próprio banco para que todos os dispositivos vejam o mesmo estado.
CREATE OR REPLACE FUNCTION public.update_order_status(
  p_token text,
  p_order_id uuid,
  p_status text,
  p_enabled boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  cur text;
BEGIN
  IF p_token IS NULL OR length(p_token) < 32 OR p_order_id IS NULL
     OR p_status NOT IN ('received', 'sent') THEN
    RETURN false;
  END IF;

  SELECT token_hash INTO cur FROM public.menu_admin WHERE id = 1;
  IF cur IS NULL OR cur <> encode(digest(p_token, 'sha256'), 'hex') THEN
    RETURN false;
  END IF;

  IF p_status = 'received' THEN
    UPDATE public.orders
       SET received_at = CASE WHEN coalesce(p_enabled, false) THEN now() ELSE NULL END
     WHERE id = p_order_id;
  ELSE
    UPDATE public.orders
       SET sent_at = CASE WHEN coalesce(p_enabled, false) THEN now() ELSE NULL END
     WHERE id = p_order_id;
  END IF;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.update_order_status(text, uuid, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_order_status(text, uuid, text, boolean) TO anon, authenticated, service_role;
