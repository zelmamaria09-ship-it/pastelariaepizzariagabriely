CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text,
  customer_phone text,
  mode text,
  total numeric,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.create_order(p_details jsonb)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n bigint;
BEGIN
  IF p_details IS NULL OR length(p_details::text) > 20000 THEN
    RAISE EXCEPTION 'invalid order';
  END IF;
  INSERT INTO public.orders(customer_name, customer_phone, mode, total, details)
  VALUES (left(p_details->>'name', 120), left(p_details->>'phone', 30), left(p_details->>'mode', 20),
          NULLIF(p_details->>'total','')::numeric, p_details)
  RETURNING number INTO n;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.create_order(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO anon, authenticated;