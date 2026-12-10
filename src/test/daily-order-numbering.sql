-- Run through Lovable Cloud's data tool. All test rows/counters roll back.
DO $$
DECLARE n bigint; x bigint; day_key date; tok text := encode(extensions.gen_random_bytes(32),'hex'); history jsonb;
BEGIN
  BEGIN
    IF EXISTS(SELECT 1 FROM public.orders) THEN RAISE EXCEPTION 'Expected empty orders after authorized cleanup'; END IF;
    day_key := (clock_timestamp() AT TIME ZONE 'America/Cuiaba')::date;
    n := public.create_order('{"name":"daily-sql-test","phone":"66999999999","mode":"retirada","total":13,"lines":[]}'::jsonb);
    IF n<>1 THEN RAISE EXCEPTION 'First daily number must be 1, got %',n; END IF;
    n := public.create_order('{"name":"daily-sql-test","total":13}'::jsonb);
    IF n<>2 THEN RAISE EXCEPTION 'Second daily number must be 2'; END IF;
    INSERT INTO public.orders(created_at,details) VALUES ((day_key+1)::timestamp AT TIME ZONE 'America/Cuiaba','{}') RETURNING daily_number INTO n;
    IF n<>1 THEN RAISE EXCEPTION 'Next day must start at 1'; END IF;
    INSERT INTO public.orders(created_at,details) VALUES (((day_key+1)::timestamp AT TIME ZONE 'America/Cuiaba')-interval '1 second','{}') RETURNING daily_number INTO n;
    IF n<>3 THEN RAISE EXCEPTION '23:59:59 must use previous day counter'; END IF;
    INSERT INTO public.orders(created_at,details) VALUES ((day_key+1)::timestamp AT TIME ZONE 'America/Cuiaba','{}') RETURNING daily_number INTO n;
    IF n<>2 THEN RAISE EXCEPTION 'Midnight must use next day counter'; END IF;
    BEGIN
      UPDATE public.orders SET daily_number=1 WHERE order_date=day_key AND daily_number=2;
      RAISE EXCEPTION 'Duplicate daily number was accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    UPDATE public.menu_admin SET token_hash=encode(extensions.digest(tok,'sha256'),'hex') WHERE id=1;
    history := public.list_today_orders(tok);
    IF jsonb_array_length(history)<>5 THEN RAISE EXCEPTION 'Shared history did not include both days'; END IF;
    IF EXISTS(SELECT 1 FROM jsonb_array_elements(history) o WHERE o->>'number' IS DISTINCT FROM o->>'daily_number' OR o->>'order_date' IS NULL) THEN RAISE EXCEPTION 'History daily fields wrong'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Rollback successful tests';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: creation 1/2, next-day 1/2, midnight, duplicate rejection and shared history; test data rolled back';
  END;
END;
$$;