# CooKink Backend

The backend is a Node.js and Express API for CooKink. It handles authentication, users, recipes, posts, comments, saves, collections, follows, reports, meal planning, notifications, messaging, AI endpoints, uploads, premium checkout, and admin workflows.

## Purpose

This project owns the HTTP API, Socket.IO gateway, MongoDB data models, scheduled jobs, upload signing, payment webhooks, and AI service integration for CooKink.

## Express API

```bash
npm install
cp .env.example .env
npm run dev
```

Default API URL: `http://localhost:5001`.

## MongoDB

The API uses MongoDB through Mongoose. Configure `MONGO_URI` in `.env` before starting the server.

## Environment Variables

See `.env.example` for the full local template. Required values depend on the feature being used:

- Core: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`
- Web links: `CLIENT_URL`, `FRONTEND_URL`, `WEB_CLIENT_URL`
- Admin login: `ADMIN_USERNAME`, `ADMIN_PASSWORD`
- Cloudinary uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- PayOS premium checkout: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_RETURN_URL`, `PAYOS_CANCEL_URL`
- Email: `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
- AI: `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL`
- Jobs: `CRON_TIMEZONE`, `PREMIUM_PENDING_PAYMENT_TTL_MINUTES`

## Scripts

```bash
npm run dev
npm start
npm run backfill:collections
npm run migrate:ratings:dry
npm run migrate:ratings
npm run backfill:comments:dry
npm run backfill:comments
npm run migrate:posts:remove-images:dry
npm run migrate:posts:remove-images
```

## Folder Structure

```text
.
|-- server.js       # HTTP server and Socket.IO bootstrap
|-- scripts/        # One-off project scripts
|-- src/
|-- package.json
`-- package-lock.json
```

## Source Folders

```text
src/
|-- app.js      # Express app and route mounting
|-- config/     # Database and provider configuration
|-- constants/
|-- controllers/
|-- jobs/
|-- middlewares/
|-- models/
|-- routes/
|-- scripts/
|-- services/
|-- sockets/
`-- utils/
```

## Main API Areas

- `/api/auth`
- `/api/recipes`
- `/api/posts`
- `/api/saves`
- `/api/collections`
- `/api/ai`
- `/api/uploads`
- `/api/follows`
- `/api/users`
- `/api/premium`
- `/api/payments`
- `/api/conversations`
- `/api/notifications`
- `/api/meal-plans`
