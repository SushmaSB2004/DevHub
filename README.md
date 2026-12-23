# DevHub

DevHub is a personal developer workspace built with React, Spring Boot, and MySQL.

## Current features

- Personal account registration and login using BCrypt password hashes and signed JWTs.
- Private project, task, and bug report CRUD.
- Reusable code snippet library with search and copy.
- Saved API requests with a browser-based request runner.
- Workspace summary and analytics from persisted data.

This first full-stack version is intentionally for individual developers. Team roles, invitations, notifications, screenshot file uploads, API collections, and production deployment hardening are not implemented yet. Bug reports can include a screenshot URL. API requests run in the browser, so the target API must permit cross-origin requests (CORS).

## Run locally

Requirements: Java 21+, Node.js, and MySQL 8.

Create a MySQL database (or use a MySQL account that can create it):

```sql
CREATE DATABASE devhub;
```

In PowerShell, set local database credentials and a fresh signing secret, then start the backend:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "<your local MySQL password>"
$secretBytes = New-Object byte[] 64
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($secretBytes)
$env:JWT_SECRET = "base64:$([Convert]::ToBase64String($secretBytes))"
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

In a second terminal, start the React app:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the terminal. The development server proxies `/api` to `http://localhost:8080`.

`spring.jpa.hibernate.ddl-auto=update` is for local development only. Use schema migrations and a managed signing secret before deployment. The API integration test suite uses an isolated H2 database and does not need MySQL credentials:

```powershell
Set-Location .\backend
.\mvnw.cmd test
```
