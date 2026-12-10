ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS daily_number bigint;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_date date;
UPDATE public.orders SET order_date=(created_at AT TIME ZONE 'America/Cuiaba')::date, daily_number=number WHERE order_date IS NULL OR daily_number IS NULL;
CREATE UNIQUE INDEX orders_date_daily_number_key ON public.orders(order_date, daily_number);
ALTER TABLE public.orders ALTER COLUMN number RESTART WITH 1;

CREATE TABLE public.order_daily_counters (
  order_date date PRIMARY KEY,
  last_number bigint NOT NULL DEFAULT 0
);
GRANT ALL ON public.order_daily_counters TO service_role;
ALTER TABLE public.order_daily_counters ENABLE ROW LEVEL SECURITY;
INSERT INTO public.order_daily_counters(order_date,last_number)
SELECT order_date,max(daily_number) FROM public.orders WHERE order_date IS NOT NULL GROUP BY order_date;

CREATE OR REPLACE FUNCTION public.assign_daily_order_number()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE day_key date;
BEGIN
  day_key := (NEW.created_at AT TIME ZONE 'America/Cuiaba')::date;
  INSERT INTO public.order_daily_counters(order_date,last_number) VALUES(day_key,1)
  ON CONFLICT(order_date) DO UPDATE SET last_number=order_daily_counters.last_number+1
  RETURNING last_number INTO NEW.daily_number;
  NEW.order_date := day_key;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_daily_order_number() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER assign_daily_order_number BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.assign_daily_order_number();

CREATE OR REPLACE FUNCTION public.create_order(p_details jsonb)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE n bigint;
BEGIN
  IF p_details IS NULL OR jsonb_typeof(p_details) <> 'object' OR length(p_details::text)>20000 THEN RAISE EXCEPTION 'invalid order'; END IF;
  INSERT INTO public.orders(customer_name,customer_phone,mode,total,details,created_at)
  VALUES(left(p_details->>'name',120),left(p_details->>'phone',30),left(p_details->>'mode',20),NULLIF(p_details->>'total','')::numeric,p_details,clock_timestamp())
  RETURNING daily_number INTO n;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.create_order(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.list_today_orders(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions
AS $$
DECLARE cur text; res jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token)<32 THEN RETURN NULL; END IF;
  SELECT token_hash INTO cur FROM public.menu_admin WHERE id=1;
  IF cur IS NULL OR cur<>encode(extensions.digest(p_token,'sha256'),'hex') THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'number',daily_number,'daily_number',daily_number,'order_date',order_date,'created_at',created_at,'details',details,'received_at',received_at,'sent_at',sent_at) ORDER BY created_at DESC,number DESC),'[]'::jsonb)
  INTO res FROM public.orders;
  RETURN res;
END;
$$;
REVOKE ALL ON FUNCTION public.list_today_orders(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_today_orders(text) TO anon,authenticated,service_role;
COMMENT ON COLUMN public.orders.number IS 'Internal global sequence retained for compatibility. Customer-facing number is daily_number.';
COMMENT ON COLUMN public.orders.order_date IS 'Order creation date in America/Cuiaba, assigned by trigger.';