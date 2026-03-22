# TiffinTrack 🍱

Kerala-style home food delivery PWA — connecting home cooks with local customers.

## Monorepo Structure

```
tiffintrack/
├── client/   # React PWA (CRA + PWA template)
├── server/   # Node.js + Express API
└── README.md
```

## Quick Start

### 1. Configure environment

```bash
# server/.env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/tiffintrack
JWT_SECRET=your_super_secret_key_here
NODE_ENV=development

# client/.env
REACT_APP_API_URL=http://localhost:5000/api
```

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Run in development

```bash
npm run dev
```

- API: http://localhost:5000
- App: http://localhost:3000

## Tech Stack

| Layer       | Technology                              |
|-------------|------------------------------------------|
| Frontend    | React 18, Context API, React Query, CSS Modules |
| Backend     | Node.js, Express                        |
| Database    | MongoDB Atlas (Mongoose)                |
| Auth        | JWT + OTP (console.log in dev)          |
| Maps        | Leaflet + OpenStreetMap (picker), Google Maps URL (route) |
| Messaging   | WhatsApp `wa.me` deep links             |
| PWA         | CRA PWA template, service worker        |

## Notes

- OTP is **console.log only** in development. Replace with SMS provider before production.
- Max ~10 customers per provider (MVP — Google Maps waypoint limit).
- One provider per customer (MVP — single `providerId` ref in Customer model).
- No `whatsapp-web.js` — deep links only.
