# ScoutSaaS — Frontend

React 19 + Vite + Tailwind single-page app for ScoutSaaS. Talks to the backend API
(auth-aware fetch client: access token in memory + an HttpOnly refresh cookie), with a
3D hero on the login screen.

- **Dev:** `npm install` then `npm run dev`.
- **Build:** `npm run build` (outputs `dist/`).
- **Config:** set `VITE_API_BASE` to the backend URL, e.g. `https://<backend>/api/v1`
  (defaults to `http://localhost:8081/api/v1`).
