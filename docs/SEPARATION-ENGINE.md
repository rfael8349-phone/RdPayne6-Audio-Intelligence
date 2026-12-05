# Real Stem Separation Engine

## Current implementation

The web client now includes a real separation workflow and the repository includes a separate Node.js API service. The service uses Replicate's Demucs model, cjwbw/demucs, with htdemucs_6s (the six-source variant, including guitar and piano) and requests WAV output.

The model currently exposes these outputs:
- vocals
- drums
- bass
- guitar
- piano
- other

The application presents returned files as independent audio players and provides authenticated WAV downloads through the backend. The existing original-audio player remains separate. Full shared-playhead synchronization, solo/mute mixing, persistent stem assets in the project bundle, and automatic cleanup are follow-up work.

## Architecture

iPhone / desktop browser
- Local original-audio player
- Explicit remote-upload consent
- HTTPS request + short-lived session token
  |
  v
RdPayne6 Separation API (Node 20+)
- Access-code session exchange
- HMAC-signed 12-hour session
- 100 MiB upload limit
- CORS allowlist
- Replicate server-side client
  |
  v
Replicate / Demucs HTDemucs
- vocals, drums, bass, guitar, piano, other

The Replicate token is stored only as a server environment variable. It is never sent to the browser. The browser does not call Replicate directly.

## Deploy the backend

The static GitHub Pages site cannot execute the Node API. Deploy the backend as a separate web service. A Render Blueprint is included in render.yaml.

1. Open the repository in Render and create a new Blueprint deployment from render.yaml.
2. Configure the required environment variables:
   - REPLICATE_API_TOKEN: a token created in the Replicate account.
   - AUDIO_INTELLIGENCE_ACCESS_CODE: a private access code of your choice.
   - SESSION_SIGNING_SECRET: a long random secret (Render can generate it).
   - ALLOWED_ORIGINS: keep the GitHub Pages origin shown in the Blueprint, unless the frontend is hosted elsewhere.
3. Wait until the service is healthy at /health.
4. Copy the HTTPS service URL into the app's “Dirección del servidor” field.
5. Enter the private access code and press “Conectar motor”.
6. Import an audio file, tick the explicit upload-consent checkbox, and press “Separar canción”.

Never paste the Replicate token into the app, browser console, repository, or this chat. Do not commit .env files.

## Processing behavior

- Input is limited to 100 MiB in this first server implementation.
- The backend submits a background prediction and the browser polls its status.
- The browser can stop polling, but this does not cancel the remote prediction. A remote task may continue and incur provider charges.
- Generated files are retrieved through an authenticated backend route.
- The app currently shows each returned stem in its own player. They are generated from the same source mix, but synchronized shared transport is not yet implemented.
- The model's “other” output is residual content, not a promise that every remaining instrument has been individually identified.
- Separation is an estimate. Leakage, artifacts, and source overlap are possible.

## Cost and privacy

Remote processing can incur Replicate charges. Review current model and hardware pricing in the provider account before running long or repeated jobs. The consent checkbox is required for every separation request. The input is uploaded to the configured backend and forwarded to Replicate for inference. Do not upload audio unless you have the right to process it.

## Verification status

The repository contains the client workflow and backend implementation. It is not yet end-to-end verified because the backend still needs to be deployed with the user's own provider token and access code, then tested with a real audio file. A successful frontend build alone does not prove that the remote model has completed a separation.
