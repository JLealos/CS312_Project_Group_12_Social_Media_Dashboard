# Dashboard API contract

Base: `http://localhost:3001/api`. JSON requests use `Content-Type: application/json`. Success: `{ "data": ... }`. Failure: `{ "error": { "message": "..." } }`. Fields use snake_case. IDs are positive integers. List endpoints return arrays, including an empty array when no records exist.

## Routes

| Method | Path | Request / result |
| --- | --- | --- |
| GET | /health | Public; database connectivity and demo mode |
| POST | /auth/register | `{email, password, display_name}`; 201 public user; then log in |
| POST | /auth/login | `{email, password}`; token, expires_at, public user |
| GET | /auth/me | Current public user |
| POST | /auth/logout | Invalidates current token; `{logged_out:true}` |
| GET | /accounts | Owned accounts: id, platform, handle, display_name, connection_status, is_sample |
| POST | /accounts | Create a simulated account using platform, handle, display_name; 201 |
| PATCH | /accounts/:id | Set connection_status to demo or disconnected |
| POST | /accounts/:id/refresh | Generate fixed sample activity and a daily sample metric snapshot |
| GET | /activity | Owned feed; optional account_id, platform, and type filters; newest first |
| GET | /metrics | Owned daily snapshots; optional account_id, from, to filters; oldest date first |
| GET | /metrics/summary | Same filters; per-account sample summaries and unavailable metric labels |
| GET | /dashboard | accounts, activity_items, saved_posts counts; mode |
| GET | /drafts | All owned saved posts, including scheduled ones; newest updated first |
| GET | /drafts/:id | One owned saved post |
| POST | /drafts | account_id and content required; status and scheduled_at optional; 201 + Location header |
| PATCH | /drafts/:id | Partial update using any draft input fields; 200 updated record |
| DELETE | /drafts/:id | 200 `{id,deleted:true}` |

Except health, registration, and login, all routes require `Authorization: Bearer <token>`. Tokens remain valid through an Express restart, expire in eight hours, and are hashed in the database. Email is normalized to lowercase; password is 12-128 characters; display_name is 1-100 characters. Duplicate email returns 409. Malformed login fields (including a password outside the 12-128 character bound) return 400. Well-formed credentials that do not match, or a missing/expired token, return 401. The reserved demo email also returns 409 on registration.

Draft input:

```json
{"account_id":1,"content":"Meet us at the trail cleanup!","status":"draft","scheduled_at":null}
```

Use an ID returned by `/accounts`; don't hard-code the example ID. `content` is trimmed and must contain 1-2200 characters. `status` accepts `draft` (default), `scheduled`, or `cancelled`. Creating a scheduled record or explicitly updating its status/scheduled_at requires a future timezone-qualified ISO timestamp, e.g. a browser-generated `new Date(selectedDate).toISOString()`. `scheduled_at` can be null for drafts. Unknown body fields, malformed JSON, invalid IDs, and invalid input return 400. Bodies over 32 KB return 413. Missing or other users' draft IDs return 404. Server errors return 500 with no internal database details. There is no PUT route.

Phase 2 adds `timezone` (a valid timezone name, default UTC) and `simulate_failure` (boolean, default false) to POST/PATCH. The timezone is display metadata; the offset-qualified scheduled_at remains the authoritative instant. Nate should send `Intl.DateTimeFormat().resolvedOptions().timeZone` plus the chosen instant. Responses also include `processed_at` and `failure_reason`, initially null.

Run `npm run worker` in a separate terminal (checks every five seconds), or `npm run worker:once` for one batch. The worker processes up to 100 due rows per batch. Success becomes `simulated`, never `published`. Disconnected accounts or simulate_failure=true become `failed` with a reason. Reconnect and explicitly PATCH a failed record to draft or to scheduled with a new future time; clear simulate_failure to retry successfully. No automatic retry occurs. PATCH cancelled to reschedule; DELETE removes a saved record. Processed simulated records reject PATCH with 409; create a new draft instead. Client-supplied simulated/failed status is rejected.

The worker locks post/account rows and transitions them in one database statement. Concurrent workers skip locked rows; cancellation/edits and disconnects serialize with processing. A cancellation committed before processing prevents it; a worker that wins first may already complete the simulation. This guarantees at-most-once local transitions per scheduling attempt, not exactly-once delivery to an external platform. The worker sends no network requests. Tests scope worker processing to their disposable owner so existing user schedules are not consumed.

Example saved post response (IDs and timestamps vary):

```json
{"data":{"id":4,"account_id":1,"content":"Meet us at the trail cleanup!","status":"draft","scheduled_at":null,"is_sample":false,"created_at":"2026-11-16T01:00:00.000Z","updated_at":"2026-11-16T01:00:00.000Z"}}
```

Activity fields: id, account_id, platform, handle, type, actor, content, occurred_at, is_sample. Types: post, comment, message, notification. Metrics fields: id, account_id, snapshot_date, followers, impressions, engagements, is_sample, platform, handle. snapshot_date is a YYYY-MM-DD string, not a timestamp. Metrics are daily sample counts; no live statistics or inferred audience demographics are supplied.

## Minimal React connection

### Phase 2 simulated accounts

All accounts remain local simulations; there is no OAuth, external connection, or provider token. Supported platform labels are `instagram`, `facebook`, and `x`. Creation requires a handle and display_name of 1-100 characters. A duplicate owner/platform/handle returns 409. PATCH accepts only `connection_status`. Missing/foreign account IDs return 404 for mutations. Accounts include `last_refreshed_at` (initially null).

Refresh inserts four explicitly labeled sample activity types once per account and one synthetic metric snapshot per UTC day. Repeated/concurrent refreshes do not duplicate records. It returns `{mode: "simulation", inserted, account}`; inserted counts new activity rows. A disconnected account returns 409 without modifying data. Disconnect retains historical feed, metrics, and drafts; reconnect uses status `demo`. Refresh does not fetch live posts, DMs, or notifications.

### Phase 2 analytics

Both metrics routes accept inclusive `from=YYYY-MM-DD` and `to=YYYY-MM-DD` calendar dates and an optional `account_id`. Omitted bounds are open-ended. Invalid dates, reversed ranges, repeated parameters, and unknown filters return 400. A missing or foreign-owned account returns no records. `/metrics` keeps its existing array response.

`/metrics/summary` returns `{mode: "sample", unavailable_metrics: ["unique_reach", "audience_demographics", "live_metrics"], accounts: [...]}`. Each account includes `account_id`, `platform`, `handle`, the first/last observed `from`/`to`, `snapshot_count`, `followers`, `follower_change`, `impressions`, `engagements`, `engagement_rate_percent`, and `is_sample`. Empty periods return an empty accounts array. Dates describe observations, not guaranteed daily coverage.

Followers use the last snapshot, never a sum across dates. Follower change is last minus first within the selected period; a single snapshot returns null because growth cannot be determined. Daily sample impressions and engagements are summed; engagement rate is `100 * engagements / impressions`, rounded to two decimals, or null with zero impressions. These definitions apply to the seeded daily dataset; live cumulative provider metrics need their own normalization before using these calculations. No unique reach or audience data is inferred.

Example: `/metrics/summary?account_id=1&from=2026-11-10&to=2026-11-12` (replace 1 with an owned account ID). Nate can use `/metrics` for chart points and `/metrics/summary` for matching cards with identical filters.

```js
const API = 'http://localhost:3001/api';
async function api(path, { token, body, ...options } = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error.message);
  return payload.data;
}
const session = await api('/auth/login', {
  method: 'POST',
  body: { email: 'demo@example.com', password: 'DemoDashboard312!' },
});
const accounts = await api('/accounts', { token: session.token });
const draft = await api('/drafts', {
  method: 'POST', token: session.token,
  body: { account_id: accounts[0].id, content: 'My saved draft' },
});
// Reload this list when a screen mounts or after a successful mutation.
const drafts = await api('/drafts', { token: session.token });
```

Keep the token in React state for a session or sessionStorage for reload continuity in this local demo; clear it on logout/401. Demo token storage is not a production security design. Render content as text (never raw HTML). Show sample/demo labels on account, feed, and analytics screens. A browser refresh loads drafts by GET; there is no localStorage draft persistence requirement. Display scheduled_at in the viewer's timezone and clearly say publication is not active.

## PowerShell demonstration

```powershell
$base = 'http://localhost:3001/api'
Invoke-RestMethod "$base/health"
$session = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{email='demo@example.com';password='DemoDashboard312!'} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($session.data.token)"}
$accounts = Invoke-RestMethod "$base/accounts" -Headers $headers
$draft = Invoke-RestMethod "$base/drafts" -Method Post -Headers $headers -ContentType 'application/json' -Body (@{account_id=$accounts.data[0].id;content='Saved from PowerShell'} | ConvertTo-Json)
Invoke-RestMethod "$base/drafts/$($draft.data.id)" -Headers $headers
# Stop and restart Express, then repeat the GET with the same headers.
Invoke-RestMethod "$base/drafts/$($draft.data.id)" -Method Patch -Headers $headers -ContentType 'application/json' -Body '{"content":"Updated from PowerShell"}'
Invoke-RestMethod "$base/drafts/$($draft.data.id)" -Method Delete -Headers $headers
```

## Screen-to-API mapping

| React widget/action | Source and interpretation |
| --- | --- |
| Account cards | GET /accounts; render the returned count (currently 3 sample accounts) rather than hard-coding the mockup's 2 |
| Feed / recent activity | GET /activity; newest first; slice for a dashboard preview |
| Saved posts count | GET /dashboard saved_posts includes both drafts and scheduled records |
| Scheduled-only count | GET /drafts, filter status === 'scheduled'; do not label saved_posts as scheduled |
| Next planned post | GET /drafts, filter scheduled records with future scheduled_at and choose the earliest; show an empty state if none |
| Follower chart | GET /metrics; group by account_id and plot followers against snapshot_date; these are snapshots, not values to sum across days |
| Impressions / engagement | GET /metrics impressions and engagements; use selected accounts and explicit date range; do not relabel impressions as unique Reach |
| Last 7 sample days | Anchor to the latest snapshot_date in the dataset (November 15, 2026), not today's date; label the sample date range |
| Top posts / audience / unique reach | No data or endpoint supplied; show unavailable for Phase 1 |
| Connect / disconnect | POST /accounts and PATCH /accounts/:id; label as demo account management |

Content-only PATCH requests can edit overdue scheduled records. Schedule/status changes still require a future time when the resulting status is scheduled. Concurrent partial edits lock the row before merging: omitted fields retain the latest saved values. Unknown fields and null characters are rejected; IDs accept positive integer JSON numbers or decimal strings, never arrays.
