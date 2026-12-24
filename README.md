# DevHub – All-in-One Developer Workspace

##  About the Project

DevHub is a full-stack developer workspace designed to simplify software development activities. It provides a centralized platform where developers can manage projects, organize tasks, report bugs, save reusable code snippets, and manage API requests.

The application aims to improve productivity by bringing essential development tools together in one place.

## Features

- **User Authentication:** Secure registration and login using password hashing and JWT authentication.
- **Project Management:** Create, view, update, and delete projects.
- **Task Management:** Organize tasks with status, priority, and due dates.
- **Bug Tracking:** Report, update, and track software bugs.
- **Code Snippet Library:** Save, edit, search, and reuse frequently used code.
- **API Request Workspace:** Save API requests and execute them directly from the browser.
- **Analytics Dashboard:** View project statistics, completed tasks, pending tasks, and unresolved bugs.

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- Lucide React

### Backend
- Java
- Spring Boot
- Spring Data JPA
- Spring Security
- JWT Authentication
- REST APIs
- Maven

### Database
- MySQL

### Testing and Development Tools
- H2 Database (for automated tests)
- Postman
- Visual Studio Code
- Git and GitHub

## Project Architecture

DevHub follows a frontend-backend architecture:

1. **React.js:** Provides the interactive user interface.
2. **Spring Boot:** Handles business logic and REST API operations.
3. **Spring Security and JWT:** Handle user authentication and protected API access.
4. **Spring Data JPA:** Manages database operations.
5. **MySQL:** Stores user accounts and workspace information.

## Project Structure

```text
APPlication/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/devhub/
│   │   │   │       ├── auth/
│   │   │   │       └── workspace/
│   │   │   └── resources/
│   │   └── test/
│   └── pom.xml
│
├── src/
│   ├── App.jsx
│   ├── api.js
│   ├── main.jsx
│   └── styles.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Installation and Setup

### Prerequisites

- Java 21 or later
- Node.js and npm
- MySQL 8
- Git

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd APPlication
```

### Step 2: Configure MySQL

Create the database:

```sql
CREATE DATABASE devhub;
```

### Step 3: Start the Backend

Open a terminal and navigate to the backend folder:

```powershell
cd backend
```

Configure your database credentials and JWT secret using environment variables:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"

$secretBytes = New-Object byte[] 64
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($secretBytes)
$env:JWT_SECRET = "base64:$([Convert]::ToBase64String($secretBytes))"
```

Start Spring Boot:

```powershell
.\mvnw.cmd spring-boot:run
```

Backend runs on:

`http://localhost:8080`

### Step 4: Start the Frontend

Open another terminal in the main project folder:

```bash
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173/`

## Testing

Run backend tests using:

```powershell
cd backend
.\mvnw.cmd test
```

The automated backend tests use an H2 test database.

## Future Enhancements
Project Status: In Progress

DevHub is currently under development. The core functionalities are being implemented, with additional features planned to make it a complete developer collaboration and project management platform.

- Team collaboration and invitations
- Real-time notifications
- Screenshot file uploads for bug reports
- Advanced analytics
- Improved API request collections
- Production deployment and security hardening

This project is actively being developed, and new features and improvements will be added progressively.

## Project Objective

The main objective of DevHub is to make software development more organized and productive by providing developers with a centralized platform for managing their everyday development activities.

## Conclusion

DevHub is a full-stack development project that demonstrates the integration of React.js, Java Spring Boot, REST APIs, JWT authentication, and MySQL to build a practical developer workspace.
