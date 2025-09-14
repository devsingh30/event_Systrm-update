# Event Management System (No Express backend) - Updated Schema & VS Code step-by-step

This repository contains:
- `backend/` — Node.js backend using the built-in `http` module (no Express).
- `frontend/` — React app with Bootstrap and role-based redirects & protected routes.
- `backend/scripts/create_schema.sql` — SQL schema including tables:
  - `users`, `organizers`, `events`, `participants`, `registrations`
- `README` (this file) — step-by-step setup for VS Code (Windows / macOS / Linux).

---

## What the new tables are for
- `users` — all user accounts (roles: admin, organizer, participant).
- `organizers` — extra organizer profile information linked to a `users` record.
- `events` — event records created by organizers or admins.
- `participants` — optional participant profiles (extra metadata about participants).
- `registrations` — actual signups for events; stores status and notes. This is where registrations are recorded.

---

## Step-by-step: Open in VS Code and run locally

### Prerequisites
- Node.js (v16+ recommended)
- npm
- PostgreSQL installed and running
- (Optional) `psql` CLI available in PATH or use pgAdmin

### 1) Open the project in VS Code
1. Launch VS Code.
2. `File` → `Open Folder...` → select the `event-management-system` folder (where this README is).
3. Open an integrated terminal: View → Terminal (or `Ctrl+``).

### 2) Create PostgreSQL database and run schema
#### Option A — using `psql` (recommended for terminal users)
1. In the VS Code terminal, run (PowerShell / Bash):
   ```bash
   # create database (you may be prompted for postgres user password)
   psql -U postgres -c "CREATE DATABASE event_system;"
   ```
   If `psql` is not on your PATH on Windows, use the full path to psql.exe:
   ```powershell
   "C:\Program Files\PostgreSQL\14\bin\psql.exe" -U postgres -c "CREATE DATABASE event_system;"
   ```

2. Load the schema file (from the repo):
   ```bash
   psql -U postgres -d event_system -f backend/scripts/create_schema.sql
   ```

#### Option B — using pgAdmin (GUI)
1. Open pgAdmin and connect to your server.
2. Right-click `Databases` → `Create` → `Database...` and create `event_system`.
3. Open Query Tool for `event_system` and open the file `backend/scripts/create_schema.sql` (File → Open), then execute the script (F5).

### 3) Backend setup & run (in VS Code)
1. In VS Code terminal, open a new terminal tab and change directory:
   ```bash
   cd backend
   ```
2. Copy `.env.example` to `.env` and edit it:
   - On macOS / Linux:
     ```bash
     cp .env.example .env
     ```
   - On Windows PowerShell:
     ```powershell
     copy .env.example .env
     ```
   Open `.env` (double-click in VS Code explorer) and set these values:
   ```
   PORT=5000
   DATABASE_URL=postgres://postgres:YOUR_PG_PASSWORD@localhost:5432/event_system
   JWT_SECRET=your_super_secret_key
   JWT_EXPIRES_IN=7d
   BCRYPT_SALT_ROUNDS=10

   ADMIN_NAME=Admin
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=admin123
   ```
   Replace `YOUR_PG_PASSWORD` and change admin password and email as desired.

3. Install backend dependencies:
   ```bash
   npm install
   ```

4. (Optional) Create admin user:
   ```bash
   npm run create-admin
   ```
   Expected output: `Created admin id: X` (or an error if already exists).

5. Start backend server:
   ```bash
   npm start
   ```
   The server will print `Server running on port 5000` (or whatever PORT you set).

6. Quick API check: open a new terminal tab and run:
   ```bash
   curl http://localhost:5000/
   ```
   Response:
   ```json
   { "msg": "Event Management API (no express)" }
   ```

### 4) Frontend setup & run (in VS Code)
1. Open a new terminal tab and change directory:
   ```bash
   cd ../frontend
   ```

2. Copy `.env.example` to `.env` if you want to override API URL (optional):
   ```bash
   cp .env.example .env
   ```
   Edit `.env` if necessary:
   ```
   REACT_APP_API_URL=http://localhost:5000/api
   ```

3. Install frontend dependencies:
   ```bash
   npm install
   ```

4. Start frontend dev server:
   ```bash
   npm start
   ```
   Open http://localhost:3000 (should open automatically).

### 5) Using the app
- Register at `/register`.
- Login at `/login` — you'll be redirected based on role:
  - `admin` → `/admin`
  - `organizer` → `/organizer`
  - `participant` → `/participant`
- Create events at `/create` (requires `organizer` or `admin` role).
- Registrations are recorded in the `registrations` table. Organizer profiles can be stored in `organizers`, and participant profiles in `participants`.

---

## Troubleshooting tips
- `psql: command not found` → add PostgreSQL `bin` directory to PATH or use pgAdmin.
- `Error: connect ECONNREFUSED` → ensure Postgres is running and DATABASE_URL is correct.
- If `npm start` for frontend fails, delete `node_modules` and retry `npm install`.
- Check backend logs in VS Code terminal for stack traces.

---

If you'd like, I can:
- Update backend endpoints to write/read from the `registrations` and `organizers` tables (currently the basic backend uses `participants` and `participants` controller).
- Provide SQL seed data (sample users, organizers, events, registrations).
- Create a migration script to convert existing `participants` usage into `registrations` usage.

Tell me which you prefer next and I'll update the code accordingly.
