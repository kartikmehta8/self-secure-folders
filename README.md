![Banner](./banner.png)

Electron desktop application for managing **encrypted folders gated by Self-powered identity verification**.

![App](./app.png)

The app lets you:

- Configure local folders whose contents are encrypted with AES‑256‑GCM.
- Attach per-folder access rules (minimum age, gender, OFAC) based on Self verification parameters.
- Require a successful Self proof (QR + mobile app) before decrypting and opening a folder.

## Project Structure

- `package.json` (root) – Electron entry point and workspace scripts.
- `electron/`
  - `main.js` – Electron main process:
    - Manages encrypted folder metadata and keys.
    - Encrypts/decrypts folders using AES‑256‑GCM.
    - Exposes folder APIs to the renderer via a secure preload bridge.
  - `preload.js` – Exposes `window.electronAPI` for folder CRUD and open actions.
- `client/` – Next.js renderer (Electron UI)
  - Uses the Inter font and a teal/brown theme with shadcn-style cards and animations.
  - Renders Self QR codes using `@selfxyz/qrcode`.
  - Lets users configure encrypted folders and trigger verification before opening.
- `server/` – Express backend for Self verification
  - Uses `SelfBackendVerifier` from `@selfxyz/core`.
  - Uses an in-memory config store to support per-folder verification rules (age, OFAC).
  - Exposes:
    - `POST /api/config` – register verification rules for a given folder/config ID.
    - `POST /api/verify` – verify proofs from the Self app.
    - `GET /debug/last-result` – return the last verification result (used by the UI).

## Prerequisites

- Node.js 18+ (Self SDK recommends Node 22; you may see engine warnings on other versions).
- npm (comes with Node).
- Self mobile app on staging with mock passports.

## Setup

Install dependencies once at the workspace root (this installs Electron) and in the backend/UI:

```bash
cd /path/to/self-electron
npm install

cd server
npm install

cd ../client
npm install
```

## Environment Configuration

### Backend (`server/.env`)

Example:

```env
PORT=3001
SELF_SCOPE=demo1-scope
SELF_ENDPOINT=https://your-ngrok-id.ngrok-free.app/api/verify
```

- `PORT` – local port for Express.
- `SELF_SCOPE` – must match the frontend `NEXT_PUBLIC_SELF_SCOPE`.
- `SELF_ENDPOINT` – public URL for `/api/verify` (typically an ngrok URL pointing to your local backend).

### Renderer / Electron UI (`client/.env` or `client/.env.local`)

Example:

```env
NEXT_PUBLIC_SELF_APP_NAME=Self Secure Folders
NEXT_PUBLIC_SELF_SCOPE=demo1-scope
NEXT_PUBLIC_SELF_ENDPOINT=https://your-ngrok-id.ngrok-free.app/api/verify
NEXT_PUBLIC_SELF_DEBUG_ENDPOINT=http://localhost:3001/debug/last-result
NEXT_PUBLIC_SELF_CONFIG_ENDPOINT=http://localhost:3001/api/config
```

- `NEXT_PUBLIC_SELF_SCOPE` must equal `SELF_SCOPE`.
- `NEXT_PUBLIC_SELF_ENDPOINT` must equal `SELF_ENDPOINT`.
- `NEXT_PUBLIC_SELF_DEBUG_ENDPOINT` points to the local debug endpoint to read the last verification result.
- `NEXT_PUBLIC_SELF_CONFIG_ENDPOINT` points to the backend config endpoint used to register per-folder rules.

## Running the Stack (Development)

1. **Start the backend**

   ```bash
   cd server
   npm run dev
   ```

   - Listens on `http://localhost:3001`.
   - Endpoints:
     - `POST /api/config` – set verification rules for a `configId` (folder).
     - `POST /api/verify` – main verification endpoint.
     - `GET /debug/last-result` – returns the last verification result.

2. **Expose the backend to Self (for real device testing)**

   ```bash
   ngrok http 3001
   ```

   - Use the ngrok URL (e.g. `https://xxxx.ngrok-free.app/api/verify`) in both:
     - `SELF_ENDPOINT`
     - `NEXT_PUBLIC_SELF_ENDPOINT`

3. **Start the Next.js renderer**

   ```bash
   cd client
   npm run dev
   ```

   - Serves the UI at `http://localhost:3000`.

4. **Start the Electron shell**

   From the repository root:

   ```bash
   npm run dev:electron
   ```

   - Electron loads the Next.js UI and wires `window.electronAPI` to the main process.
   - Encrypted folders and keys are stored in Electron&apos;s user data directory:
     - Encrypted content: `encrypted-folders/`
     - Decrypted view (temporary when opening): `decrypted-folders/`

5. **End-to-end flow**

   - In the Electron app:
     - Use the configuration panel on the right to choose a source folder on disk.
     - Set the folder label, minimum age, gender requirement, and OFAC requirement.
     - Save to encrypt the folder (AES‑256‑GCM).
   - In the folders panel:
     - Click **Open** on a folder.
     - A Self QR code appears; scan it with the Self app (staging, mock passports).
     - The backend verifies the proof against the folder-specific rules (age, OFAC).
     - If all requirements are satisfied:
       - The UI switches from the QR view to a short **“Decrypting this folder…”** loader.
       - The Electron main process decrypts the encrypted copy into `decrypted-folders/<folder-id>/`.
       - Your OS file explorer (Finder, Explorer, etc.) opens at that decrypted location.
