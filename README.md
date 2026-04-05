# Inventory App Deployment

## Project structure

- `src/` - Vite React frontend
- `api/` - Vercel serverless API routes
- `models/` - Mongoose models
- `lib/server/` - Mongo connection, validation, audit, and HTTP helpers
- `vercel.json` - SPA rewrite configuration for Vercel

## Environment variables

Set these in Vercel and locally:

- `MONGODB_URI` - MongoDB Atlas connection string
- `VITE_APP_ROLE` - Demo UI role (`admin`, `verifier`, `operator`)
- `VITE_DEMO_USER_ID` - Demo session id
- `VITE_DEMO_USER_NAME` - Demo display name
- `VITE_DEMO_USER_EMAIL` - Demo display email

## Local development

1. Copy `.env.example` to `.env`
2. Set `MONGODB_URI`
3. Install dependencies with `npm install`
4. Run the frontend with `npm run dev`
5. For Vercel-style API development, run `vercel dev` if you use the Vercel CLI

## Deployment to Vercel

1. Push the repo to GitHub
2. Import the project into Vercel
3. Add the environment variables listed above
4. Ensure MongoDB Atlas network access allows Vercel to connect
5. Deploy

## Notes

- Auth is intentionally disabled in this deployment profile
- Inventory CRUD runs through `/api/items`
- Replacements, users, invitations, reports, and audit logs have matching API routes
