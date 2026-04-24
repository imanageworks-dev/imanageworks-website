# iManageWorks Payment + Automation System

## Project structure
- `index.html`, `platform.html`, `students.html`, `universities.html`, etc. — Static website pages.
- `server.js` — Express backend for health checks, payment-success forwarding, webhook verification, and static file hosting.
- `students.json` — Auto-generated ledger of captured student payment records.
- `.env.example` — Environment variables required for local/dev/prod.
- `render.yaml` — Render deployment configuration.

## Local run guide
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and set values:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
   - `MAKE_WEBHOOK_URL`
   - `PORT` (optional, defaults to 3000)
3. Run server:
   ```bash
   npm start
   ```
4. Validate service health:
   ```bash
   curl http://localhost:3000/health
   ```

## Endpoints
- `GET /health` → `{ "status": "ok" }`
- `GET /api/config` → frontend-safe Razorpay key configuration
- `POST /api/payment-success` → forwards enrollment details to Make.com webhook
- `POST /webhook` → verifies Razorpay webhook signature and logs `payment.captured` records to `students.json`
