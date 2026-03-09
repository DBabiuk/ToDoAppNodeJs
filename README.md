# Todo App

A full-stack task management application with Auth0 authentication, priority levels, due dates, and categories.

![App Screenshot](assets/screenshot.png)

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 19, Vite 7                    |
| Backend   | Node.js, Express 5                  |
| Database  | PostgreSQL 18, TypeORM              |
| Auth      | Auth0 (OpenID Connect)              |

## Features

- **Authentication** via Auth0 — sign in / sign out, all data is user-scoped
- **Task CRUD** — create, complete, update, delete tasks
- **Priority levels** — High / Medium / Low with colour-coded badges
- **Due dates** — overdue tasks are highlighted in red
- **Categories** — group tasks; tasks JOIN categories via a foreign key
- **Filtering** — by status (all / active / completed), priority, and category
- **Sorting** — by newest, oldest, due date, or priority (all server-side)

## Project Structure

```
todo-backend/
  entities/
    Task.js         # TypeORM entity — tasks table
    Category.js     # TypeORM entity — categories table
  data-source.js    # PostgreSQL DataSource config
  index.js          # Express server and API routes
  .env              # Environment variables (copy from .env.example)
  .env.example      # Template — commit this, not .env

todo-frontend/
  src/
    App.jsx         # React app (single component)
    App.css         # Styles
  vite.config.js    # Dev proxy config
```

## API Reference

### Tasks
| Method   | Endpoint             | Description                                  |
|----------|----------------------|----------------------------------------------|
| `GET`    | `/api/tasks`         | Get tasks (supports `status`, `priority`, `categoryId`, `sortBy`, `order`) |
| `POST`   | `/api/tasks`         | Create task (`title`, `priority`, `dueDate`, `categoryId`) |
| `PUT`    | `/api/tasks/:id`     | Update task fields                           |
| `DELETE` | `/api/tasks/:id`     | Delete task                                  |

### Categories
| Method   | Endpoint             | Description                                  |
|----------|----------------------|----------------------------------------------|
| `GET`    | `/api/categories`    | Get all categories for the current user      |
| `POST`   | `/api/categories`    | Create category (`name`)                     |
| `DELETE` | `/api/categories/:id`| Delete category (tasks are un-categorised)   |

### Auth
| Method   | Endpoint             | Description                         |
|----------|----------------------|-------------------------------------|
| `GET`    | `/auth/status`       | Returns `{ logged_in, user }`       |
| `GET`    | `/login`             | Redirect to Auth0 login             |
| `GET`    | `/logout`            | Redirect to Auth0 logout            |

## Local Setup

### Prerequisites

- Node.js 18+
- PostgreSQL running locally

### 1. Create the database

```sql
CREATE DATABASE todo_db;
```

### 2. Configure environment variables

Copy the template and fill in your Auth0 credentials:

```bash
cp todo-backend/.env.example todo-backend/.env
```

```env
AUTH0_SECRET=<your-secret>
AUTH0_CLIENT_ID=<your-client-id>
AUTH0_ISSUER_BASE_URL=https://<your-domain>.auth0.com
AUTH0_BASE_URL=http://localhost:5000
PORT=5000

# Optional — defaults shown
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=todo_db
```

### 3. Install dependencies

```bash
cd todo-backend  && npm install
cd todo-frontend && npm install
```

### 4. Run in development

```bash
# Terminal 1 — backend (auto-creates DB tables on first run)
cd todo-backend
node index.js

# Terminal 2 — frontend dev server with hot reload
cd todo-frontend
npm run dev       # http://localhost:5173
```

The Vite dev server proxies all `/api`, `/auth`, `/login`, `/logout` requests to the Express backend automatically.

### 5. Build for production

```bash
cd todo-frontend
npm run build
cp -r dist/* ../todo-backend/public/
```

Then run only the backend — it serves the built React app as static files.

```bash
cd todo-backend
node index.js     # http://localhost:5000
```
