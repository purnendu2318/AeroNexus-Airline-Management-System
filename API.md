# API and acceptance tests

Use the same HTTP session for each workflow. GET /api/csrf returns token. Send its value as X-CSRF-TOKEN on every write. Renew the token after authentication. All payloads are JSON except form login. The application is bound to loopback.

| Method and URL | Contract |
|---|---|
| GET /api/updates | Authenticated account’s schedule changes and confirmation timestamps. |
| PUT /api/updates/{eventId} | Confirm an owned update. Repeated requests preserve the first timestamp. |
| GET /api/admin/impact | Admin only. Update status for bookings still on affected flights. |
| POST /api/bookings/{pnr}/service | Set operation to move. Send id, seat and nextSeat. Only pre-check-in moves within the same cabin are allowed. |
| GET /api/departures | Public managed services and sold counts without passenger records. |
| GET or PUT /api/profile | Signed-in nickname and preferred airport. |
| GET or POST /api/help | Read own messages or send subject and question. Admin sees the shared inbox. |
| PUT /api/admin/help/{id} | Admin only. Set response on an open request. |
| GET /api/admin/reservations | Admin only. Booking references, usernames, amounts and cancellation status. |
| POST /api/register | username, password. Creates a passenger. |
| POST /api/login | Form fields username and password. HTTP 204 sets session. |
| POST /api/logout | Invalidates the session. |
| GET /api/state | Current account trips, anonymous inventory, shared schedule and revision. Administrators also receive a sales view. |
| PUT /api/admin/operations | Admin only. Send revision and ops. A stale revision returns 409. |
| POST /api/holds | items array with id, from, to, date (YYYY-MM-DD), seat, cabin and price. All seats held or none. Returns token and expiry in epoch milliseconds. |
| DELETE /api/holds/{token} | Release an owned hold. |
| POST /api/bookings | token, names in seat order, extra (0, 350, 900 or 1250) and wallet boolean. Reusing a successful token returns the same PNR. |
| POST /api/bookings/{pnr}/cancel | Releases all seats and credits the booking once. |
| POST /api/bookings/{pnr}/change | id and seat for check-in, or id and target for a delayed leg transfer. |

## Example checkout

Use a fresh session and an available seat. Fetch a CSRF token, register a test passenger, log in with form data, and fetch a new CSRF token. Keep the session cookie throughout. The following example assumes a valid hold returned by POST /api/holds.

```http
POST /api/bookings HTTP/1.1
Content-Type: application/json
X-CSRF-TOKEN: <current token>
Cookie: JSESSIONID=<session>

{"token":"<hold token>","names":["Demo Passenger"],"extra":0,"wallet":false}
```

Read `pnr` from the successful JSON response. If the response is lost, repeat the same request with the same session and hold token. Verify the PNR in GET /api/state. The [executable example](tests/booking_race.py) computes a dated fare and makes the requests in order.

| HTTP status | Next step |
|---|---|
| 401 | Sign in and refresh the CSRF token. |
| 403 | Check the role and CSRF token. |
| 409 | Refresh availability or reload the current schedule revision before retrying a conflicting change. |

## Automated smoke test

Run only against a fresh local test database on port 8080. With Python 3 and requests installed run python tests/booking_race.py while the server is running. The test creates four disposable passenger accounts, attempts to reserve the same seat simultaneously and checks authorisation, receipt replay, cancellation, transaction rollback and fare validation. It leaves test rows and one ten-minute hold. Use a separate working directory for a throwaway H2 file.

## Manual tests

- Register, reserve two seats per leg on a return journey and reload after payment. Both legs should appear under one PNR.
- Confirm a second signed-in account cannot see your passenger name or cancel your PNR.
- Run two admin browser sessions. Save one gate change and then try another from a stale view. Refresh after the conflict.
- Let a checkout expire and confirm the same seat becomes available to another account.

## Additional services

- GET /api/admin/history returns the most recent 40 prior schedule revisions. Administrative access is required. The browser adds the current state to the viewer.
- POST /api/bookings/{pnr}/service accepts id, seat and operation. Send bag to advance a checked-in bag or upgrade to move an unchecked economy traveller to the first available business seat. Both require an active booking owned by the current account. Reload state after each write because the seat identifier may change.

## Browser regression

Use only an isolated fresh database with a new test admin. Set AERO_ADMIN_PASSWORD to the same test-only password for the server and script. Install Python Playwright and Chromium, then run python tests/journey.py. The test uses both roles, creates bookings, changes gates, submits and answers support requests, schedules inspections and saves screenshots. The CHROMIUM variable can specify an alternate executable.
