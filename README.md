# Medi-X Healthcare Portal

Medi-X is an academic demonstration of a patient-facing healthcare portal. It brings appointments, medication schedules, health records, doctor information, notifications, and account settings into one React application. Demo data is fictional; do not use the project to store real patient information.

## Features

- Patient sign-in and registration with protected routes.
- Dashboard summaries and health trend visualizations.
- Appointment booking, rescheduling, cancellation, and history.
- Medication schedules and dose tracking.
- Searchable health records and reports.
- Doctor directory, notifications, profile, settings, support, and admin demo pages.
- Responsive layouts, theme switching, loading and error states, and retry actions for failed data requests.

## Stack

- **Frontend:** React, Vite, React Router, Redux Toolkit, Context API, CSS.
- **Backend:** Node.js, Express, Mongoose, MongoDB, JSON Web Tokens, Nodemailer.
- **Deployment:** Vercel configuration serves the frontend and routes `/api/*` requests to the Express API.
- **Quality checks:** Vitest, React Testing Library, and ESLint.

## Run locally

### 1. Install dependencies

From the repository root:

```bash
npm install
npm --prefix server install
```

### 2. Configure the backend

Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`. To send real email, also configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` for an SMTP account you control. Keep credentials out of Git and out of chat. `CLIENT_URL` should include the local frontend origin; the example already includes Vite's default address.

### 3. Start the backend

In one terminal, from the repository root:

```bash
npm run server
```

The Express API listens on port 5050 by default. It connects to MongoDB and seeds fictional evaluation records when the database is available.

### 4. Start the frontend

In a second terminal:

```bash
npm run dev
```

Open the local address printed by Vite. Vite forwards `/api` requests to `http://localhost:5050`; set `VITE_API_TARGET` if the backend uses another address. For a separately hosted API, set `VITE_API_URL` to its base URL before building the frontend.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run server` | Start the Express/MongoDB backend. |
| `npm run build` | Create the production frontend build in `dist/`. |
| `npm run preview` | Preview the production frontend build locally. |
| `npm run lint` | Run ESLint. |
| `npm test` | Run the Vitest and React Testing Library suite. |

## Deployment

The root `vercel.json` builds the frontend and rewrites `/api/*` to `api/index.js`, which initializes and serves the Express app. Configure `MONGODB_URI`, `JWT_SECRET`, and the SMTP variables in the deployment platform's environment settings, then redeploy. Check `/api/status` and confirm `smtpConfigured` is `true`. The Email Notifications page only reports success when the SMTP endpoint confirms a live send; if SMTP is missing or fails, the app reports failure instead of claiming the email was sent. Email templates may contain fictional health details, so test only with demo data and an email address you control.

## Evaluation preparation

Use [`docs/EVALUATION-GUIDE.md`](docs/EVALUATION-GUIDE.md) for a short demo sequence, viva topics, and a pre-evaluation checklist. Team members should describe their own contributions and understand the submitted code.
