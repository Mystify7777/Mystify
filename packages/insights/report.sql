-- One result set, with the most active entries first within each dimension.
WITH breakdown AS (
  SELECT dimension, label, visitor_id, visit, active_ms
  FROM insights.sessions
  CROSS JOIN LATERAL (VALUES
    ('overview', 'All visits'),
    ('mode', mode),
    ('surface', surface),
    ('mode / surface', mode || ' / ' || surface),
    ('project', project_id)
  ) AS dimensions(dimension, label)
  WHERE label IS NOT NULL
), totals AS (
  SELECT dimension, label, count(DISTINCT (visitor_id, visit)) AS visits,
    count(DISTINCT visitor_id) AS unique_browsers, sum(active_ms) AS duration
  FROM breakdown GROUP BY dimension, label
)
SELECT dimension, label, visits, unique_browsers,
  round(duration / 1000.0, 2) AS active_seconds,
  round(duration / (visits * 1000.0), 2) AS avg_seconds_per_visit,
  round(100.0 * duration / (SELECT sum(active_ms) FROM insights.sessions), 2) AS share_pct
FROM totals
ORDER BY (dimension = 'overview') DESC, dimension, duration DESC, label;
