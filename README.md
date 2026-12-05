# Campus Connect

Campus Connect includes a Flask API backed by Supabase and the U-Loop React frontend. `backend/` contains the API and its pinned Python dependencies; `frontend/` contains the event website. The root `render.yaml` configures both Render services.

## Run the frontend locally

1. In `frontend/`, copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. The profile picker reads only `users.id` and requires the project to allow anonymous reads for those IDs.
3. Install dependencies and start Vite:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Run locally

1. Install Python 3.14.10 (the version configured for Render).
2. In `backend/`, copy `.env.example` to `.env` and fill in your Supabase project URL and publishable key.
3. Create a virtual environment, install the dependencies, and start the server:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   python app.py
   ```

   The API listens at `http://localhost:5000`. On macOS or Linux, activate the environment with `source .venv/bin/activate` instead.

## Deploy to Render

1. Push this repository to GitHub.
2. In Render, create or sync a **Blueprint** from the repository and apply `render.yaml`. It defines the Flask API service and the `u-loop-frontend` static site.
3. Set the API service's `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
4. Set the `u-loop-frontend` static site's `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then choose **Save, rebuild, and deploy**. These Vite values are embedded during the build.

The frontend builds from `frontend/` with `npm ci && npm run build` and publishes `dist/`. Render routes SPA paths back to `index.html`. The API installs `backend/requirements.txt`, starts Gunicorn on Render's `$PORT`, and checks `/` for health. Do not use a Supabase service-role key in frontend settings or commit environment files.

## API routes

- `GET /` — service information and route list
- `GET /api/events` — list events
- `GET /api/events/<id>` — retrieve an event
- `POST /api/registrations` — register a user (`{"user_id": "...", "event_id": "..."}`)
- `GET /api/me/registrations?user_id=<id>` — list a user's registrations
- `GET /api/events/<id>/registrations` — list registrations for an event

The Supabase project must have the `events`, `registrations`, and `users` tables and the relationships expected by these routes.
