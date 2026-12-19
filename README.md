# student-application-tracking-system
A web-based platform for forwarding and tracking student applications

## Running the backend

The backend requires Java 17 and a PostgreSQL database named `sams_db`.
Set the database password in the `DB_PASSWORD` environment variable before
starting the backend. `DB_URL` and `DB_USERNAME` can also be set to override
the default local database URL and username.

In PowerShell:

```powershell
$env:DB_PASSWORD = "<your PostgreSQL password>"
cd backend
.\mvnw.cmd spring-boot:run
```
