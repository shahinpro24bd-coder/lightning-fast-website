-- Changes the admin panel's username and/or password. Runs only from the
-- server route that has already checked the current password and the session.
CREATE OR REPLACE FUNCTION public.admin_set_password(
  p_username text,
  p_new_username text,
  p_new_password text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_accounts WHERE username = p_username) THEN
    RETURN false;
  END IF;

  UPDATE public.admin_accounts
  SET
    username = coalesce(nullif(p_new_username, ''), username),
    password_hash = CASE
      WHEN p_new_password IS NULL OR p_new_password = '' THEN password_hash
      ELSE extensions.crypt(p_new_password, extensions.gen_salt('bf'))
    END,
    updated_at = now()
  WHERE username = p_username;

  -- A password change signs every existing admin session out.
  DELETE FROM public.admin_sessions WHERE username = p_username;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_password(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_password(text, text, text) TO service_role;