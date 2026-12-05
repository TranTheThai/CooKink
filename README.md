# CooKink

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Push%20Ready-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> Project banner placeholder: add a CooKink product banner or hero screenshot here.

CooKink is a multi-platform cooking application with a React web client, an Expo mobile client, and an Express/MongoDB API. It supports recipe discovery, recipe creation, posts, collections, meal planning, messaging, notifications, AI-assisted cooking, admin moderation, and premium subscriptions.

## Table Of Contents

- [Features](#features)
- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Run Backend](#run-backend)
- [Run Web](#run-web)
- [Run Mobile](#run-mobile)
- [Screenshots](#screenshots)
- [Roadmap](#roadmap)
- [Contributors](#contributors)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Features

- Authentication, profiles, password recovery, and email verification.
- Recipe search, discovery, ratings, collections, saves, and view history.
- Post creation with recipe attachments, comments, likes, reports, and moderation.
- Meal planning for today, weekly planning, and monthly planning.
- AI chat and AI-assisted recipe creation.
- Premium checkout and subscription state handling through PayOS.
- Real-time messaging and notifications with Socket.IO.
- Admin dashboard for users, recipes, posts, categories, reports, and settings.

## Architecture Overview

CooKink is organized as three applications that communicate over HTTP and WebSocket APIs:

- `CooKink_Backend` exposes REST endpoints, MongoDB models, background jobs, upload signing, payment webhooks, and Socket.IO events.
- `CooKink_Web` consumes the API from a browser-based React/Vite client and contains user-facing and admin routes.
- `CooKink_Mobile` consumes the same API from an Expo Router application for Android, iOS, and web.

```text
Web Client  ---- REST / Socket.IO ----\
                                      Backend API ---- MongoDB
Mobile App  ---- REST / Socket.IO ----/     |      \
                                            |       Cloudinary
                                            |       PayOS
                                            `---- AI Providers
```

## Technology Stack

- Web: React, TypeScript, Vite, React Router, Zustand, i18next, Socket.IO client.
- Mobile: Expo Router, React Native, TypeScript, NativeWind, Expo Notifications, Socket.IO client.
- Backend: Node.js, Express, MongoDB, Mongoose, Socket.IO, Cloudinary, PayOS, Nodemailer, OpenAI-compatible AI clients.
- Tooling: npm, TypeScript, Prettier configuration, Git attributes, EditorConfig.

## Repository Structure

```text
CooKink/
|-- CooKink_Backend/   # Express API, MongoDB models, sockets, jobs, scripts
|-- CooKink_Web/       # React web application
|-- CooKink_Mobile/    # Expo Router mobile application
|-- docs/              # UML and design documentation
|-- .github/           # GitHub issue and pull request templates
|-- .editorconfig
|-- .gitattributes
|-- .gitignore
`-- README.md
```

## Installation

Install dependencies in each application:

```bash
cd CooKink_Backend
npm install

cd ../CooKink_Web
npm install

cd ../CooKink_Mobile
npm install
```

## Environment Variables

Create local `.env` files from the examples:

```bash
cp CooKink_Backend/.env.example CooKink_Backend/.env
cp CooKink_Web/.env.example CooKink_Web/.env
cp CooKink_Mobile/.env.example CooKink_Mobile/.env
```

Never commit real secrets. Keep database URLs, JWT secrets, provider keys, email credentials, Cloudinary credentials, PayOS credentials, and AI provider keys local.

## Run Backend

```bash
cd CooKink_Backend
npm run dev
```

Default API URL: `http://localhost:5001`.

## Run Web

```bash
cd CooKink_Web
npm run dev
```

Default local URL: `http://localhost:5173`.

## Run Mobile

```bash
cd CooKink_Mobile
npm start
```

Use the Expo CLI output to open Android, iOS, Expo Go, or web. For physical devices, set `EXPO_PUBLIC_API_BASE_URL` to a LAN-accessible backend URL.

## Screenshots

Add current product screenshots before release:

- Web home/feed
- Recipe detail
- Recipe creation
- Mobile home
- Mobile recipe creation
- Admin dashboard

## Roadmap

- Stabilize mobile TypeScript errors.
- Add automated linting and CI checks.
- Add focused unit/integration tests around shared API services.
- Add release screenshots and deployment documentation.
- Review dependency declarations for direct mobile navigation imports.

## Contributors

- CooKink project contributors

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

## Acknowledgements

- React, React Native, Expo, Express, MongoDB, and the wider open-source ecosystem.
- Cloudinary, PayOS, and AI provider SDKs used by the application.
