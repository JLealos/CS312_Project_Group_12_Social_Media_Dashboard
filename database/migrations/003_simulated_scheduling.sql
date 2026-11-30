ALTER TABLE scheduled_posts DROP CONSTRAINT scheduled_posts_status_check;
ALTER TABLE scheduled_posts ADD CONSTRAINT scheduled_posts_status_check
  CHECK (status IN ('draft','scheduled','simulated','failed','cancelled'));
ALTER TABLE scheduled_posts ADD COLUMN timezone text NOT NULL DEFAULT 'UTC';
ALTER TABLE scheduled_posts ADD COLUMN simulate_failure boolean NOT NULL DEFAULT false;
ALTER TABLE scheduled_posts ADD COLUMN processed_at timestamptz;
ALTER TABLE scheduled_posts ADD COLUMN failure_reason text;
CREATE INDEX scheduled_posts_due ON scheduled_posts(scheduled_at) WHERE status='scheduled';
