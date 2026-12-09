# Medi-X | Healthcare Management Portal

Medi-X is a React-based healthcare management portal designed to simplify the management of patients, appointments, medications, medical reports, and other hospital-related activities.

## Features

- **Dashboard:** Overview of important healthcare information.
- **Patient Management:** Access and manage patient-related records.
- **Appointments:** View and manage appointment information.
- **Medications:** Manage medication details.
- **Medical Reports:** Access patient reports and records.
- **Doctors:** View doctor-related information.
- **Notifications:** Manage notifications and email notification settings.
- **Authentication:** Login and registration interface.
- **Admin Panel:** Access administrative features.
- **Theme Support:** User interface theme customization.

## Tech Stack

**Frontend**
- React 19
- Vite
- JavaScript
- React Router
- Redux Toolkit
- Context API
- CSS
- Lucide React Icons

**Backend**
- Node.js
- Express.js
- Nodemailer

## Project Structure

```text
medi-x/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── store/
│   │   └── slices/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
├── server.js
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/amanatpreetmann2/medi-x.git
```

### 2. Navigate to the project directory

```bash
cd medi-x
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal to view the application.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run lint` | Checks code for linting issues |
| `npm run preview` | Previews the production build |

## Backend Setup

The project includes an optional Express server for email-related functionality.

Configure the required environment variables using the provided `.env.example` file before starting the backend.

```bash
node server.js
```

## Deployment

The frontend can be deployed using platforms such as Netlify or Vercel. The project includes a Netlify redirect configuration for single-page application routing.

## Future Improvements

- Integration with a secure backend and database.
- Improved authentication and authorization.
- Automated testing.
- Enhanced patient data management.
- Improved validation and error handling.

## Note

Medi-X is an academic project and demonstration of a healthcare management interface. It is not intended for storing or processing real patient medical information.

---

**Developed as a healthcare management portal project.**