BEGIN;
CREATE OR REPLACE FUNCTION insights.prune_expired() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  DELETE FROM insights.activity WHERE received_at < now() - interval '30 days';
  DELETE FROM insights.feedback WHERE received_at < now() - interval '90 days';
  DELETE FROM insights.contact_messages WHERE received_at < now() - interval '90 days';
END;
$$;
REVOKE ALL ON FUNCTION insights.prune_expired() FROM PUBLIC;
COMMIT;
