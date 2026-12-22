# Demonstrating AeroNexus

Open http://localhost:8080 and http://localhost:8080/admin.html in two browsers with independent sessions. Use a passenger account in one and admin in the other. Use fictional details throughout.

1. Search Bengaluru to Kolkata for tomorrow. Choose the managed service AN 901 on a fresh database. Select an available seat and demonstrate the hold timer.
2. Choose the simulated UPI option and book. Check in, open the boarding pass and download a ticket. Open My account to show the gate, seat and journey timeline. Submit a fictional support question.
3. On the admin dashboard, refresh and select AN 901. Explain the difference between managed services on the map and total sales across the wider generated network. Reassign the gate to a free one. Reply in Support.
4. In the passenger browser, reopen My trips. Show the new gate. Cancel the booking and verify the credit under Wallet.

## Architecture

```mermaid
flowchart TD
    UI[HTML, CSS and JavaScript] -->|Session and CSRF token| Security[Spring Security]
    Security --> API[BookingApi]
    Security --> Help[JourneyDesk]
    Help --> JDBC
    API --> Rules[Schedule validation]
    API --> JDBC[Transactional Spring JDBC]
    JDBC --> DB[(H2 or MySQL)]
```

## Data model

```mermaid
erDiagram
    ACCOUNTS ||--o{ HELP_REQUESTS : opens
    ACCOUNTS ||--o| TRAVELLER_PROFILES : saves
    ACCOUNTS ||--o{ BOOKINGS : makes
    BOOKINGS ||--o{ JOURNEY_UPDATES : receives
    BOOKINGS ||--|{ TICKETS : contains
    ACCOUNTS ||--o{ SEATS : holds
    ACCOUNTS ||..o{ QUOTES : requests
    OPERATIONS ||..o{ REVISIONS : archives
```

Dashed links are logical associations. The schema uses a composite seat key of service, departure date and seat number. Each ticket has a sequence number within its booking. Operations stores the fleet and managed schedule as one versioned JSON document.

## Questions worth practicing

**How do you prevent duplicate sales?** The database key prevents concurrent rows for the same seat on one departure. Holds expire, and the booking transaction checks ownership before converting a hold into a sale.

**Why store revisions?** Two staff sessions may edit the same schedule. The version check rejects a stale update. Prior snapshots support the read-only history view.

**How does a payment work?** Checkout simulates method selection. No external payment provider receives data. Wallet credit is computed from cancelled bookings and wallet payments. The non-wallet payment choice is a display detail.

**What needs improvement before real deployment?** Separate role-specific data, add transactional checks for withdrawal during concurrent bookings, normalize operations tables, integrate verified payments and test failure recovery. Expense projections are illustrative.

## Resume example

Built a Java 21 and Spring Boot airline simulator with transactional seat holds, role-based dashboards, interactive route maps, PDF tickets and a relational database. Tested booking, check-in, gate reassignment and cancellation in desktop and mobile Chromium layouts.
