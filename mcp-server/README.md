# Insurance Hub — Remote MCP Server

Remote Model Context Protocol (MCP) server using **Streamable HTTP** (`stateless`) so **Gemini App (web/mobile)**, **Antigravity**, and **Gemini CLI** can query records, prepare/save invoices & quotations (with confirmation), and generate temporary signed PDF links.

It calls the existing `service/` REST API using `X-Service-Key` and does **not** connect to MongoDB directly.

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `PORT` | HTTP port (default `3003`; Render sets this automatically) |
| `MCP_API_KEY` | Random secret key (min 32 chars, e.g. `openssl rand -hex 32`) |
| `INSURANCE_API_URL` | Base URL of `service/` (e.g. `https://<your-service>.onrender.com`) |
| `SERVICE_API_KEY` | Must match `SERVICE_API_KEY` in `service/` |
| `BACKEND_TIMEOUT_MS` | Optional timeout in ms (default `90000` for Render free-tier wake-up) |

## Local Development

```bash
yarn install
cp .env.example .env   # fill in values
yarn dev
```

Build & test:

```bash
yarn build
yarn test
```

## Deploy on Render (Free Tier)

1. **`service/` (existing Web Service)** — add/update env vars:
   - `MONGO_CONNECTION_STRING` (rotated password)
   - `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY` (newly generated RS256 key pair)
   - `FIREBASE_PROJECT_ID=car-insurance-tools`
   - `SERVICE_API_KEY` (generate with `openssl rand -hex 32`)
   - `PDF_LINK_SECRET` (generate with `openssl rand -hex 32`)
   - `PDF_LINK_TTL_MINUTES=30`
   - `PUBLIC_BASE_URL=https://<your-service>.onrender.com`
2. **`mcp-server/` (new Web Service)**
   - **Root Directory:** `mcp-server`
   - **Build Command:** `yarn install --frozen-lockfile && yarn build`
   - **Start Command:** `node dist/index.js`
   - **Health Check Path:** `/health`
   - **Env Vars:** `MCP_API_KEY`, `INSURANCE_API_URL`, `SERVICE_API_KEY`

> **Render free-tier note:** Both services sleep after ~15 minutes of inactivity. The first request may take 1–2 minutes while both wake up (`mcp-server` pings `service/health` in parallel). If Gemini times out on the first call, ask again once both are awake.

## Connect Clients

### Gemini App (Web & Mobile)
1. Open `gemini.google.com` → **Settings** → **Connected Apps**
2. Under **Custom apps**, click **Add a custom app**
3. Enter:
   ```text
   https://<your-mcp-service>.onrender.com/mcp/<MCP_API_KEY>
   ```

> **Note:** Verify in Phase 0 that your Gemini App account allows connecting a custom remote MCP URL without OAuth. If Gemini App requires OAuth, switch auth accordingly.

### Antigravity (App / IDE)
1. **MCP Servers** → **Add MCP Server (+)** → **+ Custom**
2. **Server URL:** `https://<your-mcp-service>.onrender.com/mcp`
3. Click **+ Add extra header**:
   - Key: `Authorization`
   - Value: `Bearer <MCP_API_KEY>`

### Gemini CLI
Add to `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "insurance": {
      "httpUrl": "https://<your-mcp-service>.onrender.com/mcp",
      "headers": {
        "Authorization": "Bearer $INSURANCE_MCP_API_KEY"
      }
    }
  }
}
```
