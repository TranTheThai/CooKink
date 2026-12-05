# CooKink Web

The web application is the browser client for CooKink. It provides recipe discovery, post feeds, recipe creation, collections, meal planning, messaging, premium checkout, user settings, and admin workflows.

## Purpose

This project contains the production web experience and admin interface. It talks to `CooKink_Backend` over REST APIs and Socket.IO.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite dev server runs on `http://localhost:5173` by default.

## Scripts

```bash
npm run dev      # Start the Vite development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
```

## Environment

Required for local development:

```text
VITE_API_BASE_URL=http://localhost:5001/api
VITE_API_URL=http://localhost:5001
```

`VITE_API_BASE_URL` is used for REST API calls. `VITE_API_URL` is used by Socket.IO and should point to the backend origin without `/api`.

## Folder Structure

```text
.
|-- index.html
|-- public/       # Public favicon and static browser assets
|-- src/
|-- package.json
|-- tailwind.config.js
|-- tsconfig.json
`-- vite.config.ts
```

## Source Folders

```text
src/
|-- api/          # Axios client setup
|-- app/          # Router, layouts, route guards, admin app shell
|-- assets/       # Bundled static assets
|-- components/   # Shared UI and feature components
|-- context/      # React context providers
|-- data/         # Static UI data
|-- features/     # Feature-scoped components that do not fit shared folders
|-- hooks/        # Shared hooks
|-- locales/      # Translation resources
|-- pages/        # Route-level pages
|-- services/     # API service wrappers
|-- store/        # Client-side stores
|-- types/        # Shared TypeScript types
`-- utils/        # Shared utilities
```
