# Meridian 12 release checks

Compiled the Java application using the Java 21 compiler module and packaged the resources, application classes and existing Spring Boot runtime. Tested the runnable JAR in Chromium at 1366 and 390 pixels using in-memory H2.

- Guest flow included switching the cover, opening the 28-day grid, selecting a route on the fare globe, comparing departures, signing up and booking.
- Passenger flow included changing seats, downloading an ICS event, check-in, profile editing, support requests and wallet cancellation.
- Staff flow included inspection planning, booking and revenue views, support reply and a gate reassignment. The passenger acknowledged the change and an independent admin session verified confirmation.
- An H2 file from a disposable V11 installation accepted the same passenger login after upgrading to V12. Two concurrent seat requests produced one success and one conflict. Tests covered account isolation, duplicate booking protection, group rollback, fare validation, seat ownership, occupied-seat rollback and cabin restrictions.

The Windows launchers, MySQL, Docker, Maven lifecycle and third-party calendar imports were not tested in this environment. All flights, fares and transactions are simulated.
