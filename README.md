# Campus Connect

Campus Connect is a Flask API backed by Supabase. The API source and its pinned Python dependencies are in `backend/`; `render.yaml` configures the Render web service.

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
2. In Render, create a **Blueprint** from the repository and apply `render.yaml`.
3. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` when Render prompts for the values marked `sync: false`.

The blueprint installs `backend/requirements.txt`, starts Gunicorn on Render's `$PORT`, and checks `/` for health. Keep credentials in Render's environment settings or your local ignored `.env` file; do not commit them.

## API routes

- `GET /` — service information and route list
- `GET /api/events` — list events
- `GET /api/events/<id>` — retrieve an event
- `POST /api/registrations` — register a user (`{"user_id": "...", "event_id": "..."}`)
- `GET /api/me/registrations?user_id=<id>` — list a user's registrations
- `GET /api/events/<id>/registrations` — list registrations for an event

The Supabase project must have the `events`, `registrations`, and `users` tables and the relationships expected by these routes.
