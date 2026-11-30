CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.appointment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  preferred_date text,
  message text,
  page text,
  created_at timestamptz NOT NULL DEFAULT now(),
  is_read boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS appointment_requests_created_at_idx ON public.appointment_requests (created_at DESC);
GRANT ALL ON public.appointment_requests TO service_role;
ALTER TABLE public.appointment_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.admin_accounts (
  username text PRIMARY KEY,
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_accounts TO service_role;
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  token_hash text PRIMARY KEY,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_sessions_expires_at_idx ON public.admin_sessions (expires_at);
GRANT ALL ON public.admin_sessions TO service_role;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.admin_verify(p_username text, p_password text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_accounts
    WHERE username = p_username
      AND password_hash = extensions.crypt(p_password, password_hash)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.admin_verify(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_verify(text, text) TO service_role;

INSERT INTO public.admin_accounts (username, password_hash)
VALUES ('admin', extensions.crypt('admin123', extensions.gen_salt('bf')))
ON CONFLICT (username) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_set_password(p_username text, p_new_username text, p_new_password text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_accounts WHERE username = p_username) THEN
    RETURN false;
  END IF;
  UPDATE public.admin_accounts
  SET username = coalesce(nullif(p_new_username, ''), username),
      password_hash = CASE WHEN p_new_password IS NULL OR p_new_password = '' THEN password_hash
                      ELSE extensions.crypt(p_new_password, extensions.gen_salt('bf')) END,
      updated_at = now()
  WHERE username = p_username;
  DELETE FROM public.admin_sessions WHERE username = p_username;
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_password(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_password(text, text, text) TO service_role;