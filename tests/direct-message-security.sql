-- Isolated fixtures only. Run with tests/run-direct-message-security.sh.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE TABLE profiles (id uuid PRIMARY KEY, user_id uuid, suspended_at timestamptz);
CREATE TABLE blocks (blocker_profile_id uuid, blocked_profile_id uuid);
CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_a uuid, profile_b uuid, initiator_profile_id uuid,
  accepted_at timestamptz, last_message_at timestamptz,
  UNIQUE(profile_a, profile_b)
);
CREATE TABLE messages (match_id uuid REFERENCES matches, sender_profile_id uuid, body text);
INSERT INTO profiles VALUES
 ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', NULL),
 ('00000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', NULL),
 ('00000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', now());
\ir ../drizzle/migrations/0070_direct_message_active_players_only.sql

-- Each failed action must leave both tables unchanged.
CREATE FUNCTION assert_rejected(_user uuid, _target uuid, _body text, _expected text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE _error text; _before integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(_user::text, ''), false);
  SELECT count(*) INTO _before FROM messages;
  BEGIN
    PERFORM send_intro_message(_target, _body);
  EXCEPTION WHEN OTHERS THEN _error := SQLERRM;
  END;
  IF _error IS DISTINCT FROM _expected THEN
    RAISE EXCEPTION 'Expected %, received %', _expected, coalesce(_error, 'success');
  END IF;
  IF (SELECT count(*) FROM messages) <> _before THEN RAISE EXCEPTION 'Message leaked'; END IF;
END $$;

SELECT assert_rejected(NULL, '00000000-0000-4000-8000-000000000002', 'Hello', 'No profile');
SELECT assert_rejected('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'Hello', 'No profile');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003', 'Hello', 'Not allowed');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000099', 'Hello', 'Not allowed');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Hello', 'Cannot message yourself');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '  ', 'Empty message');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', repeat('a', 301), 'Message too long');
INSERT INTO blocks VALUES ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');
SELECT assert_rejected('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Hello', 'Not allowed');
SELECT assert_rejected('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Hello', 'Not allowed');
DELETE FROM blocks;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM matches) THEN RAISE EXCEPTION 'Rejected action created thread'; END IF;
  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', false);
  PERFORM send_intro_message('00000000-0000-4000-8000-000000000002', 'Hello');
  PERFORM send_intro_message('00000000-0000-4000-8000-000000000002', 'Second message');
  IF (SELECT count(*) FROM matches WHERE accepted_at IS NOT NULL) <> 1 THEN
    RAISE EXCEPTION 'Open messaging should reuse one accepted thread';
  END IF;
  IF (SELECT count(*) FROM messages) <> 2 THEN RAISE EXCEPTION 'Open messaging limited'; END IF;
  IF has_function_privilege('anon', 'send_intro_message(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous callers have execution permission';
  END IF;
  IF NOT has_function_privilege('authenticated', 'send_intro_message(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Players lost execution permission';
  END IF;
END $$;
SELECT 'All direct message security tests passed' AS result;