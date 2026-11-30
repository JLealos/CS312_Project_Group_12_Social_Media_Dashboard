// Snapshot dates are calendar labels; never interpret them in the server timezone.
export function metricFilters(query) {
  const invalid = message => { throw Object.assign(new Error(message), { status: 400 }); };
  if (Object.keys(query).some(key => !['account_id', 'from', 'to'].includes(key))) invalid('Unknown metrics filter');
  const account = query.account_id;
  if (account !== undefined && (typeof account !== 'string' || !/^[1-9][0-9]*$/.test(account) || Number(account) > 2147483647)) invalid('Invalid account_id');
  for (const key of ['from', 'to']) {
    const value = query[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') invalid(`${key} must be a valid YYYY-MM-DD date`);
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) invalid(`${key} must be a valid YYYY-MM-DD date`);
  }
  if (query.from && query.to && query.from > query.to) invalid('from must be on or before to');
  return [account === undefined ? null : Number(account), query.from ?? null, query.to ?? null];
}

export async function metricRows(database, userId, query) {
  const filters = metricFilters(query);
  const { rows } = await database.query(`SELECT m.*,c.platform,c.handle
    FROM metric_snapshots m JOIN accounts c ON c.id=m.account_id
    WHERE c.user_id=$1 AND ($2::integer IS NULL OR c.id=$2)
      AND ($3::date IS NULL OR m.snapshot_date >= $3)
      AND ($4::date IS NULL OR m.snapshot_date <= $4)
    ORDER BY m.snapshot_date,m.account_id`, [userId, ...filters]);
  return rows;
}

export function summarizeMetrics(rows) {
  const grouped = new Map();
  for (const row of rows) {
    if (!grouped.has(row.account_id)) grouped.set(row.account_id, []);
    grouped.get(row.account_id).push(row);
  }
  return {
    mode: 'sample',
    unavailable_metrics: ['unique_reach', 'audience_demographics', 'live_metrics'],
    accounts: [...grouped.values()].map(snapshots => {
      const first = snapshots[0], last = snapshots.at(-1);
      const impressions = snapshots.reduce((sum, row) => sum + row.impressions, 0);
      const engagements = snapshots.reduce((sum, row) => sum + row.engagements, 0);
      return {
        account_id: first.account_id, platform: first.platform, handle: first.handle,
        from: first.snapshot_date, to: last.snapshot_date, snapshot_count: snapshots.length,
        followers: last.followers,
        follower_change: snapshots.length > 1 ? last.followers - first.followers : null,
        impressions, engagements,
        engagement_rate_percent: impressions === 0 ? null : Math.round(engagements / impressions * 10000) / 100,
        is_sample: snapshots.every(row => row.is_sample),
      };
    }),
  };
}
