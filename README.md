# ABANDONED

A third-person 3D cooperative mystery/horror game prototype. The first chapter begins at school and continues into an abandoned cave.

## Current prototype
- Three.js 3D scene with a classroom and cave environment.
- Keyboard controls (WASD / arrows), Shift to run, E to interact.
- Basic mobile touch controls.
- Three collectible clues and an alternate-exit objective.
- A stylized, non-graphic creature encounter.
- WebSocket room server scaffold with a maximum of three players and text chat.
- Capacitor configuration for Android and Electron wrapper for Windows.

This is an early playable foundation, not a finished game. Character models, animation rigging, polished environments, voice chat, persistence, and full online testing are still pending.

## Run locally
```bash
npm install
npm run dev
```
Open the local Vite address printed in the terminal.

## Multiplayer server
In another terminal:
```bash
npm run server
```
The prototype defaults to `ws://localhost:8080`. For internet play, deploy `server/server.js` to a WebSocket-capable Node host and enter its WSS address in the game menu. GitHub Pages alone cannot host the WebSocket server.

## Android
Install Android Studio and the Android SDK, then:
```bash
npm install
npx cap add android
npm run android
```

## Windows
```bash
npm install
npm run build
npm run electron
```
A distributable installer still needs packaging/signing configuration and a successful build on Windows.

## Chatly ID
Chatly ID sign-in is not connected yet. It must be integrated against the existing Chatly ID authentication flow and verified profile schema; this prototype does not write to Firebase or modify shared profile data.

## Project status
Version 0.1.0 — initial source scaffold.