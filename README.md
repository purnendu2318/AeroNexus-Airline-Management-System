# AeroNexus · Airline Management System

[![Build and test](https://github.com/purnendu2318/AeroNexus-Airline-Management-System/actions/workflows/verify.yml/badge.svg)](https://github.com/purnendu2318/AeroNexus-Airline-Management-System/actions/workflows/verify.yml)
![Java 21](https://img.shields.io/badge/Java-21-164863)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.7-387428)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Book a flight as a passenger, change its gate as an operator, then see who has acknowledged the update. Both portals share a Spring Boot backend and a single database.

**[Try the live demo](https://aeronexus-meridian.onrender.com/)** · The free server may take about a minute to wake up. Use fictional details and a unique demo password. Accounts and bookings reset when the server restarts. Staff access is local only.

![Passenger flight search](docs/booking.png)

[Run locally](#run-locally) · [Architecture](#architecture) · [Database](#database) · [API and tests](API.md) · [Gallery](#gallery)

## Run locally

Install JDK 21 and Maven 3.9+. The default H2 database lives in `data/` and needs no separate setup.

```sh
git clone https://github.com/purnendu2318/AeroNexus-Airline-Management-System.git
cd AeroNexus-Airline-Management-System
mvn clean package
java -jar target/aeronexus-12.0.jar
```

Open [passenger booking](http://localhost:8080) and register with fictional details. All flights and payments are simulated.

For the [staff console](http://localhost:8080/admin.html), stop the server and run `.\Start-Admin.cmd` on Windows. On other systems, set `AERO_ADMIN_PASSWORD` privately before starting the server. Use at least 10 characters and at most 72 UTF-8 bytes. Sign in as `admin`. Restart normally after setup. Existing passwords are preserved.

**Try a gate change.** Use separate browser profiles for staff and passenger sessions. Book a managed departure, edit its gate in the staff console, then open passenger alerts and acknowledge the change. Refresh **Passenger updates** in the console.

## Architecture

```mermaid
flowchart TD
  P[Passenger portal] --> S[Spring Security]
  A[Staff console] --> S
  S --> J[JourneyDesk]
  S --> B[BookingApi]
  B --> V[Schedule validation]
  B --> D[(H2 or MySQL)]
  J --> D
  S --> D
```

The browser uses HTML, CSS and JavaScript. Spring Security checks sessions, roles and CSRF tokens. [BookingApi](src/main/java/in/aeronexus/BookingApi.java) coordinates seat holds, checkout and schedule changes. [JourneyDesk](src/main/java/in/aeronexus/JourneyDesk.java) serves departures, profiles, updates and support.

## Database

The [schema](src/main/resources/schema.sql) uses a composite key on service, departure and seat. Two passengers racing for one seat cannot both acquire it. Holds last ten minutes. A unique login and request ID pair lets a passenger retry checkout and recover the same booking reference.

```mermaid
erDiagram
  accounts ||--o{ bookings : makes
  accounts ||--o{ seats : holds
  accounts ||--o{ help_requests : submits
  accounts ||--o| traveller_profiles : has
  accounts ||--o{ journey_updates : receives
  bookings ||--o{ tickets : contains
  bookings ||--o{ journey_updates : generates
  quotes {
    string token PK
    string login
    bigint expires
  }
  operations {
    int id PK
    int revision
  }
  revisions {
    int revision PK
    bigint saved_at
  }
```

Lines represent declared foreign keys. Application code associates quotes with accounts and manages schedule snapshots in revisions.

## Gallery

| Explore routes | Compare fares |
|---|---|
| ![Interactive route globe](docs/globe.png) | ![Flexible travel dates](docs/fares.png) |
| **Passenger account** | **Staff console** |
| ![Account and trips](docs/account.png) | ![Operations dashboard](docs/mission.png) |
| **Destination search** | **Passenger updates** |
| ![Singapore cover](docs/singapore.png) | ![Update acknowledgements](docs/updates.png) |

## MySQL and Docker

For Docker Compose, create a local ignored `.env` with a private `DB_PASSWORD` and optionally `AERO_ADMIN_PASSWORD`. Run `docker compose up --build`. MySQL stores data in a named volume. Stop with `docker compose down`.

For a local MySQL 8 server, replace the placeholder in a private copy of [mysql-setup.sql](mysql-setup.sql) and run it once. Set `SPRING_PROFILES_ACTIVE=mysql` and `DB_PASSWORD` in the application environment before starting the JAR. Defaults are localhost, port 3306 and user aeronexus.

## Verification and licensing

[Booking race test](tests/booking_race.py) · [Browser test](tests/journey.py) · [Release checks](VERIFICATION.md) · [Features](FEATURES.md) · [Demo guide](docs/interview.md)

The workflow builds and tests the app on a disposable database and archives the JAR on success. Run regression tests only on disposable data.

Built by [Purnendu Roy](https://github.com/purnendu2318). Original project code is covered by the [MIT license](LICENSE). Bundled libraries, fonts and map data retain their respective notices.
