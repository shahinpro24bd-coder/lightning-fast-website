CREATE TABLE IF NOT EXISTS public.site_edits (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.site_edits TO service_role;
ALTER TABLE public.site_edits ENABLE ROW LEVEL SECURITY;
INSERT INTO public.site_edits (id) VALUES (1) ON CONFLICT DO NOTHING;

DELETE FROM public.admin_sessions;
DELETE FROM public.admin_accounts;
INSERT INTO public.admin_accounts (username, password_hash)
VALUES ('admin', extensions.crypt('admin123', extensions.gen_salt('bf')));

CREATE OR REPLACE FUNCTION public.admin_session_user(p_token text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT username FROM public.admin_sessions
  WHERE token_hash = encode(extensions.digest(coalesce(p_token,''), 'sha256'), 'hex')
    AND expires_at > now() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.admin_login(p_username text, p_password text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE t text;
BEGIN
  IF NOT public.admin_verify(p_username, p_password) THEN RETURN NULL; END IF;
  t := encode(extensions.gen_random_bytes(32), 'hex');
  DELETE FROM public.admin_sessions WHERE expires_at < now();
  INSERT INTO public.admin_sessions (token_hash, username, expires_at)
  VALUES (encode(extensions.digest(t, 'sha256'), 'hex'), p_username, now() + interval '12 hours');
  RETURN t;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_logout(p_token text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $$
  DELETE FROM public.admin_sessions
  WHERE token_hash = encode(extensions.digest(coalesce(p_token,''), 'sha256'), 'hex');
$$;

CREATE OR REPLACE FUNCTION public.admin_change_account(p_token text, p_current text, p_new_username text, p_new_password text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u text := public.admin_session_user(p_token);
BEGIN
  IF u IS NULL THEN RETURN 'auth'; END IF;
  IF NOT public.admin_verify(u, p_current) THEN RETURN 'wrong'; END IF;
  PERFORM public.admin_set_password(u, p_new_username, p_new_password);
  RETURN 'ok';
END; $$;

CREATE OR REPLACE FUNCTION public.admin_list_requests(p_token text)
RETURNS SETOF public.appointment_requests LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF public.admin_session_user(p_token) IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  RETURN QUERY SELECT * FROM public.appointment_requests ORDER BY created_at DESC LIMIT 300;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_mark_request(p_token text, p_id uuid, p_read boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF public.admin_session_user(p_token) IS NULL THEN RETURN false; END IF;
  UPDATE public.appointment_requests SET is_read = p_read WHERE id = p_id;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_delete_request(p_token text, p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF public.admin_session_user(p_token) IS NULL THEN RETURN false; END IF;
  DELETE FROM public.appointment_requests WHERE id = p_id;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.submit_appointment(p_name text, p_phone text, p_date text, p_message text, p_page text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE r uuid;
BEGIN
  IF length(coalesce(p_name,'')) NOT BETWEEN 1 AND 120 OR length(coalesce(p_phone,'')) NOT BETWEEN 4 AND 40 THEN
    RAISE EXCEPTION 'invalid booking';
  END IF;
  INSERT INTO public.appointment_requests (name, phone, preferred_date, message, page)
  VALUES (p_name, p_phone, nullif(p_date,''), left(nullif(p_message,''), 2000), left(nullif(p_page,''), 60))
  RETURNING id INTO r;
  RETURN r;
END; $$;

CREATE OR REPLACE FUNCTION public.get_site_edits()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT data FROM public.site_edits WHERE id = 1;
$$;

CREATE OR REPLACE FUNCTION public.admin_save_site_edits(p_token text, p_data jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
  IF public.admin_session_user(p_token) IS NULL THEN RETURN false; END IF;
  UPDATE public.site_edits SET data = coalesce(p_data,'{}'::jsonb), updated_at = now() WHERE id = 1;
  RETURN true;
END; $$;

REVOKE EXECUTE ON FUNCTION public.admin_session_user(text), public.admin_login(text,text), public.admin_logout(text),
  public.admin_change_account(text,text,text,text), public.admin_list_requests(text), public.admin_mark_request(text,uuid,boolean),
  public.admin_delete_request(text,uuid), public.submit_appointment(text,text,text,text,text), public.get_site_edits(),
  public.admin_save_site_edits(text,jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.admin_login(text,text), public.admin_logout(text),
  public.admin_change_account(text,text,text,text), public.admin_list_requests(text), public.admin_mark_request(text,uuid,boolean),
  public.admin_delete_request(text,uuid), public.submit_appointment(text,text,text,text,text), public.get_site_edits(),
  public.admin_save_site_edits(text,jsonb), public.admin_session_user(text) TO anon, authenticated, service_role;