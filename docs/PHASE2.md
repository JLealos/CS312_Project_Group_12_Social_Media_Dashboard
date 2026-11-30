# Social Media Dashboard Phase 2

Group 12: Nathanial Jarrett and Jack Lealos

## Completed Work

Jack's Phase 2 backend work extends the Phase 1 authentication, database, and saved-draft functionality.

- **Account management:** Added simulated account creation, disconnect, and reconnect. Users can manage only their own accounts.
- **Activity feed:** Added sample activity refresh and platform filtering alongside account and activity-type filters. Repeated or simultaneous refreshes do not duplicate records. Disconnected accounts cannot refresh.
- **Scheduling:** Added a worker that processes due posts, stores timezone information, and records simulated completion or a failure reason. Pending posts can be edited or cancelled. Failed posts can be rescheduled. Concurrent workers cannot process the same scheduling attempt twice.
- **Analytics:** Added account and date filters, daily sample metric storage, and summaries for followers, follower change, impressions, engagements, and engagement rate. Unavailable metrics are labeled explicitly.
- **Verification:** All 14 API tests passed against PostgreSQL. Tests cover ownership, invalid input, persistence, concurrent updates, refresh deduplication, cancellation, and simulated failure recovery. The frontend build passed.

All social account connections, activity, metrics, and publication outcomes are simulated. No paid APIs are used, and no posts are published to real social platforms.

## Video Plan

| Segment | Presenter | Demonstration |
| --- | --- | --- |
| Introduction | Both | Introduce the project, each member's contribution, and the simulated scope. |
| Dashboard and accounts | Nathanial | Sign in, navigate the dashboard, and demonstrate adding, disconnecting, and reconnecting a demo account. |
| Activity feed | Nathanial | Refresh activity and apply platform/type filters. Refresh again to show that records are not duplicated. |
| Scheduling | Nathanial and Jack | Create a scheduled post, reload to show persistence, edit its time, and cancel a separate post. Explain how the worker processes due records. |
| Completion and failure | Jack | Show a due post become simulated. Demonstrate a failed attempt, its reason, and a successful retry after correcting the cause. |
| Analytics | Nathanial and Jack | Select an account and date range. Show matching chart data and summaries; explain follower change and unavailable metrics. |
| Verification and limitations | Jack | Summarize the passing backend tests and explain that external authorization and publication are outside the simulated scope. |

## Evidence to Show

- Signed-in dashboard and account list with clear demo labels.
- Account status changing between demo and disconnected.
- Feed results changing with filters and remaining free of duplicates after another refresh.
- A saved scheduled post remaining after a page reload, with its date, time, and timezone visible.
- An edited schedule and a cancelled post that is not processed.
- A completed post labeled simulated, with its processing time.
- A failed post with a readable reason, followed by rescheduling and recovery.
- Analytics for a selected account and date range, including unavailable-metric labels.
- Backend test results supporting the verification summary.

Use screenshots of the completed webpages for the report, including accounts, filtered activity, scheduling outcomes, and analytics. Do not use code screenshots as developed-screen evidence.

## Remaining Before Recording

The backend workflows are implemented. The current React feature screens still use hardcoded samples and need to be connected to these workflows before the demonstrations above can be recorded. Complete and verify those screens, capture the report screenshots, and record both members' contributions.
