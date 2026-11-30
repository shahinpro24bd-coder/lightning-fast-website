-- Booking requests sent from the website's appointment form.
CREATE TABLE public.appointment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  preferred_date text,
  message text,
  page text,
  created_at timestamptz NOT NULL DEFAULT now(),
  is_read boolean NOT NULL DEFAULT false
);

CREATE INDEX appointment_requests_created_at_idx
  ON public.appointment_requests (created_at DESC);

-- Only the site's own server code reaches this table; visitors get no direct access.
GRANT ALL ON public.appointment_requests TO service_role;
ALTER TABLE public.appointment_requests ENABLE ROW LEVEL SECURITY;

-- Admin panel credentials, stored as a bcrypt hash.
CREATE TABLE public.admin_accounts (
  username text PRIMARY KEY,
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.admin_accounts TO service_role;
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

-- Short-lived admin sign-in sessions (token is stored hashed, never in plain text).
CREATE TABLE public.admin_sessions (
  token_hash text PRIMARY KEY,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX admin_sessions_expires_at_idx ON public.admin_sessions (expires_at);

GRANT ALL ON public.admin_sessions TO service_role;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;

-- Checks a typed username/password against the stored hash. Used only by the
-- admin sign-in route; it never returns the password itself.
CREATE OR REPLACE FUNCTION public.admin_verify(p_username text, p_password text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_accounts
    WHERE username = p_username
      AND password_hash = extensions.crypt(p_password, password_hash)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.admin_verify(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_verify(text, text) TO anon, service_role;

-- Start with the admin panel's current username and password.
INSERT INTO public.admin_accounts (username, password_hash)
VALUES ('admin', extensions.crypt('admin123', extensions.gen_salt('bf')))
ON CONFLICT (username) DO NOTHING;