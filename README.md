# MERN App (React + Tailwind + Express + MongoDB)

## Run locally
1. `npm run install:all`
2. Copy `server/.env.example` to `server/.env` and paste your MongoDB Atlas connection string
3. `npm run dev`  (starts the API on http://localhost:5001 and the site on http://localhost:5173)

## Deploy to Vercel
1. Push this folder to GitHub (the `.env` file is git-ignored on purpose)
2. Vercel → Add New Project → import the repo. Leave Root Directory as `./`
3. Add environment variable `MONGODB_URI`
4. Deploy. `vercel.json` already tells Vercel how to build everything.
