# Us Status

Private real-time 2-user status sharing app built with React (Vite) and Firebase Authentication + Firestore.

## Features

- Email/password authentication
- Only 2 predefined users are allowed
- Real-time Firestore updates with `onSnapshot`
- Each user can update only their own status
- Auto-expiry to `Idle` after 60 minutes
- Responsive single-page UI
- Deployable to Vercel or Firebase Hosting

## Project Structure

```text
src/
  firebase/
    firebaseConfig.js
  components/
    StatusButton.jsx
  pages/
    Home.jsx
  App.jsx
  index.css
  main.jsx
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file from `.env.example` and fill in your Firebase project values.

3. Open [src/firebase/firebaseConfig.js](./src/firebase/firebaseConfig.js) and replace the placeholder `uid` / `email` / `name` values inside `ALLOWED_USERS`.

4. In Firebase Authentication:
   - Enable `Email/Password`
   - Create the exact two users in Firebase Console
   - Copy their real Firebase `uid` values into `ALLOWED_USERS`

Important:
Client-side email/password signup cannot choose a custom Firebase UID. For this app, create the two accounts first in Firebase, then use login only.

5. In Firestore:
   - Create the database in production mode
   - Publish the rules from `firestore.rules`

## Run Locally

```bash
npm run dev
```

## Production Build

```bash
npm run build
```

## Deploy To Vercel

1. Push this project to GitHub.
2. In Vercel, import the repository.
3. Framework preset: `Vite`
4. Add all `VITE_FIREBASE_*` environment variables in the Vercel project settings.
5. Deploy.

Vercel will run the standard build:

```bash
npm install
npm run build
```

## Firestore Document Shape

Collection: `users`

```text
users/
  <uid_1>:
    name: string
    status: string
    updatedAt: timestamp

  <uid_2>:
    name: string
    status: string
    updatedAt: timestamp
```
