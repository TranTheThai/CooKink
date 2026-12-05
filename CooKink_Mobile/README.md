# CooKink Mobile

CooKink Mobile is the Expo Router application for Android, iOS, and web. It provides the mobile experience for recipe discovery, recipe details, post feeds, creation flows, meal planning, notifications, messaging, profile management, and premium screens.

## Purpose

This project contains the React Native client for CooKink. It uses Expo Router for file-based navigation and consumes the same backend APIs as the web client.

## Expo Setup

```bash
npm install
cp .env.example .env
npm start
```

When testing on a physical device, set `EXPO_PUBLIC_API_BASE_URL` to your backend LAN URL, for example `http://192.168.1.20:5001/api`.

## Android

```bash
npm run android
```

Use an Android emulator or a connected Android device. For local API testing from an emulator, `localhost` points to the emulator, so use a LAN IP or Android emulator host mapping as appropriate.

## iOS

```bash
npm run ios
```

Use an iOS simulator or a development build on a physical iOS device. Physical devices must be able to reach the backend URL configured in `.env`.

## Firebase

The app uses Expo Notifications. Firebase credentials are not committed to the repository. If Android push notifications are enabled for production builds, configure Firebase Cloud Messaging through Expo/EAS and keep service account credentials outside source control.

## Scripts

```bash
npm start      # Start Expo
npm run android
npm run ios
npm run web
```

## Folder Structure

```text
.
|-- app/             # Expo Router routes and layouts
|-- assets/          # Images and static assets
|-- src/
|-- app.json
|-- babel.config.js
|-- metro.config.js
|-- nativewind-env.d.ts
|-- package.json
`-- tsconfig.json
```

## Source Folders

```text
src/
|-- components/
|-- config/
|-- constants/
|-- context/
|-- hooks/
|-- services/
|-- storage/
|-- types/
`-- utils/
```
