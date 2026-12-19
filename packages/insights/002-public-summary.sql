BEGIN;

-- One fixed projection for the public connection. No identifiers, dates or notes.
CREATE OR REPLACE VIEW insights.public_summary AS
WITH eligible AS (
  SELECT count(DISTINCT (visitor_id, visit)) AS visits,
         sum(active_ms) AS duration
  FROM insights.sessions
  HAVING count(DISTINCT visitor_id) >= 10
), ranked AS (
  SELECT mode, count(DISTINCT visitor_id) AS browsers,
         rank() OVER (ORDER BY sum(active_ms) DESC) AS position
  FROM insights.sessions GROUP BY mode
)
SELECT round(visits / 10.0)::int * 10 AS approx_visits,
       round(duration / (visits * 15000.0))::int * 15 AS approx_seconds,
       (SELECT CASE WHEN count(*) = 1 AND min(browsers) >= 5 THEN min(mode) END
        FROM ranked WHERE position = 1) AS leading_mode
FROM eligible;

REVOKE ALL ON insights.public_summary FROM PUBLIC;
COMMIT;
