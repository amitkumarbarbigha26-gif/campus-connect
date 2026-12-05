# U-Loop frontend

React + Vite frontend based on the student events, organizer studio, and admin reports designs in `../design/`.

## Run locally

```sh
npm install
npm run dev
```

The event and registration API uses `https://campus-connect-2-ljqi.onrender.com`. The profile picker reads only `users.id` directly from Supabase when opened. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## API integration

- `GET /api/events` populates the event feed and overview counts.
- `GET /api/events/{id}` loads the event detail dialog.
- `POST /api/registrations` registers the locally selected profile ID for an event.
- `GET /api/me/registrations` loads passes for the selected profile ID.
- `GET /api/events/{id}/registrations` loads the selected event's attendee list.

There are no login, token, or authorization flows in this frontend. A profile ID selected from Supabase is saved in this browser and sent as `user_id` in registration requests. Only the ID column is selected; the Supabase project must allow public reads for that column/table. Never put a service-role key in frontend configuration. Event creation is not offered because it is not one of the documented API endpoints.

## Deploy to Render

The root `render.yaml` defines a Render Static Site named `u-loop-frontend`. Create or sync the Blueprint from the repository’s `main` branch. The site builds with `npm ci && npm run build` from `frontend/` and publishes `dist/`; the rewrite keeps the single-page app working on refresh.

In the `u-loop-frontend` service’s **Environment** settings, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project, then choose **Save, rebuild, and deploy**. Vite embeds these values during the build. The Supabase project must allow anonymous read access to `users.id`; only the ID column is requested. Do not use a service-role key in a browser app.
