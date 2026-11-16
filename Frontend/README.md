# Careflow clinic appointments

Careflow is a role-based clinic appointment system for patients, doctors, and clinic administrators. The React/Vite client uses the existing Express/MongoDB backend.

## Run locally

1. In `Beckend`, keep your existing `.env` and add any missing values from `.env.example` (or copy the example only if no `.env` exists). Set `MONGO_URI`, a long random `JWT_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD`. The first server start creates that admin account if it does not already exist. `IMAGEKIT_PRIVATE_KEY` is only needed for the pre-existing `/posts` image upload route. Never commit `.env`.
2. Start the API:

   ```powershell
   cd Beckend
   npm install
   npm run dev
   ```

3. In a second terminal, start the frontend:

   ```powershell
   cd Frontend
   npm install
   npm run dev
   ```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:3000`. To use another API origin, set `VITE_API_URL` in `Frontend/.env`.

## Roles and workflow

- Patients register, find doctors, request appointments, review their status, and cancel pending requests.
- Doctors sign in with their administrator-created account and approve or reject their own pending appointment requests.
- Administrators use the configured bootstrap credentials to manage users, activate/deactivate or remove patient and doctor accounts, add doctors, and view clinic statistics and appointments.

Public registration is restricted to patient accounts. Doctor and administrator passwords are stored as bcrypt hashes; protected API routes use JWT and role-based authorization.
