// Atomic local simulation; no network send occurs. Locks serialize edits,
// cancellations, disconnects, and competing workers with the transition.
export async function processDuePosts(database, {userId=null}={}) {
  const {rows}=await database.query(`WITH due AS (
    SELECT p.id,c.connection_status FROM scheduled_posts p
    JOIN accounts c ON c.id=p.account_id AND c.user_id=p.user_id
    WHERE p.status='scheduled' AND p.scheduled_at<=now()
      AND ($1::integer IS NULL OR p.user_id=$1)
    ORDER BY p.scheduled_at,p.id LIMIT 100
    FOR UPDATE OF p,c SKIP LOCKED
  ) UPDATE scheduled_posts p SET
    status=CASE WHEN due.connection_status='disconnected' OR p.simulate_failure THEN 'failed' ELSE 'simulated' END,
    failure_reason=CASE WHEN due.connection_status='disconnected' THEN 'Demo account is disconnected'
      WHEN p.simulate_failure THEN 'Requested simulation failure' ELSE NULL END,
    processed_at=now(),updated_at=now()
  FROM due WHERE p.id=due.id
  RETURNING p.id,p.status,p.failure_reason,p.processed_at`,[userId]);
  return rows;
}
