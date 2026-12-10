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

## Public multiplayer server

GitHub Pages hosts only the game website, not the WebSocket server. The game now connects to the Render WebSocket service configured in `render.yaml`.

[Deploy the ABANDONED multiplayer server to Render](https://render.com/deploy?repo=https://github.com/Dimonix-Developer/ABANDONED)

After opening the link:
1. Sign in to Render and connect GitHub if asked.
2. Review the `abandoned-game-server-dimonix` service.
3. Click **Deploy Blueprint**.
4. Wait until the service status becomes **Live**.
5. Check its `/health` page. It should return JSON with `"ok": true`.

The expected WebSocket address is `wss://abandoned-game-server-dimonix.onrender.com`. Render may take a little time to wake a free service after inactivity. If Render assigns a different public hostname, the game server address in `src/main.js` must be updated to that exact hostname.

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

## Install as an app (PWA)
The website includes a web app manifest, offline shell cache, and landscape preference.
- **Android:** open the game in Chrome, open the browser menu, and choose **Install app** / **Add to Home screen**.
- **Windows:** open the game in Chrome or Edge and use the install icon in the address bar, or Menu → Apps → Install this site as an app.
- **iPhone/iPad:** open in Safari → Share → Add to Home Screen. iOS may not allow forced landscape locking; rotate the device manually.

The in-game **Установить ABANDONED** button appears when the browser supports the install prompt.

## Android APK
The GitHub Actions workflow builds a debug APK automatically and uploads it as the **ABANDONED-Android-APK** artifact when the build jobs complete. Download the APK from the latest successful Actions run, open it on Android, and approve installation if Android asks. For local builds:
```bash
npm install
npx cap add android
npm run cap:sync
cd android
./gradlew assembleDebug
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