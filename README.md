# Integrated Blood Request and Donation Management System

A MERN web app that connects blood donors, patients, hospitals and blood banks.

## Features

- Blood requests with blood-group and city-based donor matching
- Donor registration, availability toggle and donation history
- Request status tracking: open, accepted, fulfilled, cancelled
- In-app emergency alerts to compatible, eligible donors in the same city
- Blood stock managed by blood banks
- Admin dashboard for users, requests, donations and stock
- JWT login, hashed passwords and role-based access

## Tech stack

React (Vite), Node.js, Express, MongoDB (Mongoose)

## Setup

Requirements: Node.js 20.19 or newer, and MongoDB (local or MongoDB Atlas).

Backend:

```bash
cd server
npm install
cp .env.example .env   # then edit the values
npm run seed           # creates the admin account
npm run dev
```

Frontend (second terminal):

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Run backend tests with `npm test` inside `server`.

## How to try it

1. Register a donor (for example O+, Chennai) and a patient.
2. As the patient, raise an A+ request in Chennai.
3. Log in as the donor, see the alert and accept the request.
4. Log in as the patient to see the donor's contact and mark it fulfilled.

Use a private window for the second user, since the login is shared across tabs.

## API

| Method | Endpoint | Who |
| --- | --- | --- |
| POST | /api/auth/register, /api/auth/login | Anyone |
| GET | /api/me | Logged in |
| PATCH | /api/me/availability | Donor |
| POST | /api/requests | Patient, hospital, admin |
| GET | /api/requests/mine | Logged in |
| GET | /api/requests/matching | Donor |
| POST | /api/requests/:id/accept | Donor |
| PATCH | /api/requests/:id/status | Requester, admin |
| GET | /api/notifications | Logged in |
| PATCH | /api/notifications/:id/read | Logged in |
| POST | /api/donations | Blood bank, admin |
| GET | /api/donations/mine | Donor |
| PUT | /api/stock | Blood bank |
| GET | /api/stock | Logged in |
| GET | /api/admin/overview | Admin |
| DELETE | /api/admin/users/:id | Admin |

## Limitations and future work

- Matching is by city name, not GPS distance
- Alerts are in-app (checked every 15 seconds), with no SMS or email
- Hospital and blood bank accounts are not verified
- The 90-day gap is a simplification; medical eligibility is decided by the blood bank

This is a learning project and is not for real medical use.

## Author

Yugendran S
