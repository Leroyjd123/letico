-- ============================================================
-- 003_permissions_time_zones_cleanup.sql
--
-- Safe to run more than once.
--
--   * Time zones: Postgres reads an offset like '+05:30' as POSIX (UTC−5:30,
--     the opposite of what Node and the browser mean), and rejects some
--     names Node accepts, turning the request into a 500. Streaks and daily
--     counts now go through safe_tz(): a recognised zone name, else UTC.
--   * Permissions: the API (service role) is the only writer. The public
--     key no longer allows users to edit their own row (archived_at, email…)
--     or to insert back-dated / delete reads directly. Read policies stay:
--     Realtime needs them.
--   * archived_verse_reads now cascades on user delete like verse_reads, so
--     deleting a user no longer fails on their archived reads.
--   * archive_inactive_guests(): the guest clean-up job described in
--     04_DATABASE_SCHEMA.md §8 (soft delete; never touches signed-in users).
-- ============================================================

-- ------------------------------------------------------------
-- safe_tz(tz) — the zone name if Postgres knows it, else 'UTC'.
-- Offsets and POSIX strings ('+05:30', '-0800', 'UTC+5') are refused: they
-- must start with a letter and contain no ':' (IANA names never do).
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.safe_tz(p_tz TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF p_tz IS NULL OR p_tz !~ '^[A-Za-z][A-Za-z0-9_/+-]*$' OR p_tz ~ '^(UTC|GMT)[+-]' THEN
    RETURN 'UTC';
  END IF;
  PERFORM now() AT TIME ZONE p_tz;
  RETURN p_tz;
EXCEPTION WHEN invalid_parameter_value THEN
  RETURN 'UTC';
END;
$$;

-- ------------------------------------------------------------
-- daily_read_counts / reading_streak: same results as 002, but the zone is
-- resolved once through safe_tz(). plpgsql so the resolved zone is a plain
-- value, not a function call repeated for every row.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.daily_read_counts(p_user_id UUID, p_days INT, p_tz TEXT)
RETURNS TABLE (day DATE, count INT)
LANGUAGE plpgsql
STABLE
AS $$
#variable_conflict use_column
DECLARE
  v_tz    TEXT := public.safe_tz(p_tz);
  v_days  INT  := GREATEST(p_days, 1);
  v_today DATE := (now() AT TIME ZONE public.safe_tz(p_tz))::DATE;
BEGIN
  RETURN QUERY
  WITH series AS (
    SELECT (v_today - g)::DATE AS d
    FROM generate_series(0, v_days - 1) AS g
  ),
  counts AS (
    SELECT (vr.read_at AT TIME ZONE v_tz)::DATE AS d, COUNT(*)::INT AS n
    FROM public.verse_reads vr
    WHERE vr.user_id = p_user_id
      AND vr.read_at >= ((v_today - v_days)::TIMESTAMP AT TIME ZONE v_tz)
    GROUP BY 1
  )
  SELECT s.d, COALESCE(c.n, 0)
  FROM series s
  LEFT JOIN counts c ON c.d = s.d
  ORDER BY s.d;
END;
$$;

CREATE OR REPLACE FUNCTION public.reading_streak(p_user_id UUID, p_tz TEXT)
RETURNS INT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_tz    TEXT := public.safe_tz(p_tz);
  v_today DATE := (now() AT TIME ZONE public.safe_tz(p_tz))::DATE;
  v_count INT;
BEGIN
  WITH days AS (
    SELECT DISTINCT (read_at AT TIME ZONE v_tz)::DATE AS d
    FROM public.verse_reads
    WHERE user_id = p_user_id
  ),
  islands AS (
    SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d))::INT AS grp
    FROM days
  ),
  anchor AS (
    SELECT grp FROM islands
    WHERE d IN (v_today, v_today - 1)
    ORDER BY d DESC
    LIMIT 1
  )
  SELECT COUNT(*)::INT INTO v_count FROM islands WHERE grp = (SELECT grp FROM anchor);
  RETURN COALESCE(v_count, 0);
END;
$$;

-- ------------------------------------------------------------
-- Write policies the API never relies on (it uses the service role).
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "users can update own record"  ON public.users;
DROP POLICY IF EXISTS "users can insert own reads"   ON public.verse_reads;
DROP POLICY IF EXISTS "users can delete own reads"   ON public.verse_reads;

-- ------------------------------------------------------------
-- archived_verse_reads → users: cascade like verse_reads.
-- ------------------------------------------------------------
ALTER TABLE public.archived_verse_reads
  DROP CONSTRAINT IF EXISTS archived_verse_reads_user_id_fkey;
ALTER TABLE public.archived_verse_reads
  ADD CONSTRAINT archived_verse_reads_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

-- ------------------------------------------------------------
-- archive_inactive_guests(inactive_for) — soft-deletes guests created
-- before the window with no reads inside it. Returns how many.
-- Schedule it (pg_cron / Supabase scheduled function), e.g. nightly:
--   SELECT public.archive_inactive_guests('90 days');
-- An archived guest's token stops working; the web app then starts a
-- fresh guest. Their reads stay in the database (soft delete).
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.archive_inactive_guests(p_inactive_for INTERVAL DEFAULT INTERVAL '90 days')
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
  v_archived INT;
BEGIN
  UPDATE public.users u
  SET archived_at = now()
  WHERE u.guest_token IS NOT NULL
    AND u.email IS NULL
    AND u.archived_at IS NULL
    AND u.created_at < now() - p_inactive_for
    AND NOT EXISTS (
      SELECT 1 FROM public.verse_reads vr
      WHERE vr.user_id = u.id AND vr.read_at > now() - p_inactive_for
    );
  GET DIAGNOSTICS v_archived = ROW_COUNT;
  RETURN v_archived;
END;
$$;

-- ------------------------------------------------------------
-- Only the backend (service_role) may call these.
-- ------------------------------------------------------------
REVOKE ALL ON FUNCTION public.safe_tz(TEXT)                        FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.daily_read_counts(UUID, INT, TEXT)   FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reading_streak(UUID, TEXT)           FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.archive_inactive_guests(INTERVAL)    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.safe_tz(TEXT)                      TO service_role;
GRANT EXECUTE ON FUNCTION public.daily_read_counts(UUID, INT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.reading_streak(UUID, TEXT)         TO service_role;
GRANT EXECUTE ON FUNCTION public.archive_inactive_guests(INTERVAL)  TO service_role;
