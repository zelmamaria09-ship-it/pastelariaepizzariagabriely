-- Customer order history is only available to a Supabase-authenticated,
-- SMS-confirmed phone number. The phone is read from auth.users, never from
-- a caller-supplied parameter.
CREATE OR REPLACE FUNCTION public.list_customer_orders()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  verified_phone text;
  normalized_phone text;
  result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  SELECT phone
    INTO verified_phone
    FROM auth.users
   WHERE id = auth.uid()
     AND phone_confirmed_at IS NOT NULL;

  IF verified_phone IS NULL THEN
    RAISE EXCEPTION 'verified phone required';
  END IF;

  normalized_phone := regexp_replace(verified_phone, '[^0-9]', '', 'g');
  IF left(normalized_phone, 2) = '55' AND length(normalized_phone) > 11 THEN
    normalized_phone := substr(normalized_phone, 3);
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'n', o.number,
        't', o.created_at,
        'name', coalesce(o.details->>'name', o.customer_name),
        'mode', o.details->>'mode',
        'address', o.details->>'address',
        'obs', o.details->>'obs',
        'pay', o.details->>'pay',
        'lines', coalesce(o.details->'lines', '[]'::jsonb),
        'subtotal', o.details->'subtotal',
        'fee', o.details->'fee',
        'total', coalesce(o.details->'total', to_jsonb(o.total))
      )
      ORDER BY o.created_at DESC, o.number DESC
    ),
    '[]'::jsonb
  )
  INTO result
  FROM public.orders o
  WHERE
    CASE
      WHEN left(regexp_replace(coalesce(o.customer_phone, ''), '[^0-9]', '', 'g'), 2) = '55'
       AND length(regexp_replace(coalesce(o.customer_phone, ''), '[^0-9]', '', 'g')) > 11
      THEN substr(regexp_replace(coalesce(o.customer_phone, ''), '[^0-9]', '', 'g'), 3)
      ELSE regexp_replace(coalesce(o.customer_phone, ''), '[^0-9]', '', 'g')
    END = normalized_phone;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.list_customer_orders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_customer_orders() TO authenticated;

COMMENT ON FUNCTION public.list_customer_orders() IS
  'Returns only the orders associated with the caller phone after Supabase SMS phone confirmation.';
