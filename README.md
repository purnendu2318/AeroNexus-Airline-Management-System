# AeroNexus • Meridian 12

A Java 21 airline reservation and operations simulator by Purnendu Roy. The passenger website and staff console use the same Spring Boot server.

![Passenger booking](docs/booking.png)

## Quick start from GitHub

Requires JDK 21 and Maven 3.9+ (or Docker). Clone the repository, then run:

```sh
mvn clean package
java -jar target/aeronexus-12.0.jar
```

Open [Passenger portal](http://localhost:8080) or [Staff console](http://localhost:8080/admin.html). Set a private `AERO_ADMIN_PASSWORD` environment variable before the first launch to create the admin account; on Windows, `Start-Admin.cmd` prompts for one. The launchers build from source when the packaged JAR does not exist.

## Windows quick start (downloaded release ZIP)

1. Stop earlier versions with Ctrl+C. Extract the whole archive to a new folder. Keep your previous version as a backup.
2. Optional V11 migration for the default H2 database. With both servers stopped, copy the old data folder beside the new aeronexus.jar before first launch. Never overwrite an existing database. New tables are created on startup.
3. With Java 21 installed, double-click Start.cmd. For a new staff account use Start-Admin.cmd instead and choose a unique password for admin. This launcher will not reset existing credentials.
4. Keep the terminal open. Visit [passenger booking](http://localhost:8080) or the [staff console](http://localhost:8080/admin.html). Use separate browser profiles to demonstrate both accounts simultaneously. Live Server cannot serve the API.

In the VS Code PowerShell terminal run ` .\Start.cmd ` from the extracted project directory. Java 21 can also run `java -jar aeronexus.jar` directly.

## New in Meridian 12

- Use the arrows on the cover to explore the coast, Singapore at night and a Himalayan flight. The destination button fills the flight search.
- Choose Flexible dates to compare 28 outbound dates. Use Explore by budget under the search panel to find flights on the globe. The quotes cover one adult in economy. Compare flights on the results screen uses your actual party size and cabin.
- Change an eligible seat in My trips before check-in. Download the departure as a calendar event. Estimated arrival times are for the simulation. Imported calendar events are snapshots and do not update automatically.
- On the staff website, edit a gate or departure time. Visit Passenger updates to see pending confirmations and export the list. Reopen My account or Alerts on the passenger website and choose Acknowledge. Refresh the staff list to see the confirmation. Updates are in-app only. The staff list excludes cancelled bookings and passengers already moved off that flight.

![Route finder](docs/globe.png)

![Fare comparison](docs/fares.png)

## Passenger website

Search as a guest, select a flight, then register or sign in. The application rechecks availability and fares. Choose seats, simulate payment, check in and download the PDF ticket. My account includes the next journey, saved profile, gate details, history and support. Saved destinations and checklists use browser storage.

![Account](docs/account.png)

## Staff console

Monitor departures and aircraft, change assignments, review support, schedule inspections and filter reservations. Revenue groups active ticket sales by route, current aircraft assignment or departure date. The expense forecast uses assumptions entered by the operator. Use Refresh to see another session’s changes.

![Staff overview](docs/mission.png)

## Project guide

- [Demonstration and interview notes](docs/interview.md)
- [Workflow checklist](FEATURES.md)
- [API and tests](API.md)
- [Verification](VERIFICATION.md)

The generated route network and staff-managed services share the booking flow. Operations tools cover managed services. Public search includes aggregate demand. Guest searches never reserve seats. All services, boarding passes, payment options and artwork are illustrative. Use fictional information only. No real money or airline systems are involved.

## Develop from source

Use JDK 21 and Maven. Run `mvn spring-boot:run` or `mvn clean package` followed by `java -jar target/aeronexus-12.0.jar`. Start.cmd prefers the bundled snapshot if present; a source checkout builds the executable if necessary. Rebuild after source changes.

The frontend uses HTML, CSS and JavaScript. Start at index.html, admin.html, meridian.js and station.js under src/main/resources/static. Spring Security controls access. JourneyDesk provides guest search, profiles, support and reservation summaries. BookingApi handles transactional holds, bookings and schedule writes. Schedule validates flight assignments. The default file database is H2.

## MySQL 8 setup

Start MySQL and edit the placeholder in mysql-setup.sql in a private copy. Run that copy once in Workbench. If the user exists already, use its existing password and grant the documented permissions. In a new PowerShell terminal in this folder run the following. To provision admin on first launch run Start-Admin.cmd from this same PowerShell session in place of the Java command. In a source checkout, build first with `mvn clean package` and use `java -jar target/aeronexus-12.0.jar` below.

    $env:SPRING_PROFILES_ACTIVE = "mysql"
    $env:DB_PASSWORD = (Get-Credential -UserName aeronexus -Message "Enter the MySQL application password").GetNetworkCredential().Password
    java -jar aeronexus.jar

DB_HOST defaults to localhost, DB_PORT to 3306, DB_USER to aeronexus. The application creates its ten tables on startup. Verify the startup log shows profile mysql. To switch back close the terminal and launch Start.cmd from a fresh environment. Set $env:PORT = "8090" if port 8080 is occupied and change the browser URL accordingly.


## License

AeroNexus original project code is MIT licensed. Bundled third-party libraries, maps and fonts retain their respective licenses in the source tree. This is an educational simulator, not production aviation software.
