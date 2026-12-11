# RIGHTEN STUDIO — PAN Photo Studio

React + Vite photo crop, background removal and resize tool.

## Features
- Manual crop selection with draggable frame, 8 resize handles and move support.
- Crop ratios: Free, Original, PAN 413:295, Passport 413:531 and Square.
- Brightness and contrast adjustment.
- Output presets, custom pixel dimensions, JPG/PNG/WebP and target KB compression.
- Hybrid background removal: Clipdrop cloud API first, with browser AI fallback.
- Browser AI uses the IMG.LY quantized ISNet model.

## Run locally
Requires Node.js 20 or newer.

```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Enable cloud background removal
1. Obtain a Clipdrop API key. API access and credits are controlled by Clipdrop.
2. Open the local `.env` file and set `CLIPDROP_API_KEY=your_key`.
3. Restart `npm.cmd run dev`.

The API key is read only by the Node server. It is never sent to the browser. The server sends the selected crop to Clipdrop. If the key is absent or the cloud request fails, the app automatically falls back to browser-based AI in Cloud + fallback mode.

The Clipdrop API accepts JPG, PNG or WebP images up to 25 megapixels and 30 MB. Each successful request consumes one credit. Check current provider access, pricing and terms before production use.

## Production deployment
This project requires a Node.js server for the cloud API endpoint. Deploy to a Node-capable host, set `CLIPDROP_API_KEY` as a server environment secret, run `npm install`, `npm run build`, then `npm start`. A static-only host can run browser AI but cannot run the cloud endpoint unless `server.js` is deployed separately and a same-origin API proxy is configured.

## Privacy
- Browser-only mode keeps image processing on the device.
- Cloud mode sends the selected crop to Clipdrop for background removal.
- Never commit the `.env` file or expose the API key in frontend code.