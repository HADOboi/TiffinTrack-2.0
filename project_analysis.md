# TiffinTrack Codebase Analysis Report

## 1. PROJECT OVERVIEW
- **What this app does**: TiffinTrack is a Progressive Web App (PWA) designed to manage Kerala-style home food and tiffin delivery services.
- **Problem it solves**: Organizes the daily tiffin ordering process. Traditionally, home cooks and customers manage daily recurring meals via WhatsApp or phone calls, leading to missed orders, confusing billing, and communication gaps. This app digitizes menu browsing, daily ordering, and monthly billing.
- **Users**: 
  - **Providers**: Home cooks or small cloud kitchens who publish daily menus, track orders, and manage deliveries.
  - **Customers**: Students, office workers, or families who subscribe to these tiffin services, place daily orders, and view their tabs.

## 2. TECH STACK
**Frontend:**
- **`react` / `react-dom`**: UI Library.
- **`react-router-dom`**: Client-side routing.
- **`@tanstack/react-query`**: For data fetching, caching, and server state management.
- **`leaflet` / `react-leaflet`**: Interactive maps for addresses and delivery routing.
- **`react-i18next` / `i18next`**: Internationalization (supports English and Malayalam based on DB schema).
- **`axios`**: Making HTTP requests to the backend.
- **`workbox-*` packages**: Implementing PWA features (service worker, caching, offline support).
- **Notable libraries**: 
  - *Tailwind CSS*: **Not implemented**. The app uses standard vanilla CSS ([index.css](file:///f:/Projects-internship/TiffinTrack/client/src/index.css)).
  - *Redux*: **Not implemented**.
  - *Socket.io*: **Not implemented**.

**Backend:**
- **`express`**: Web framework for Node.js.
- **`mongoose`**: ODM for MongoDB.
- **`jsonwebtoken`**: JWT-based authentication.
- **`bcryptjs`**: Included in [package.json](file:///f:/Projects-internship/TiffinTrack/package.json) but passwords aren't used (app relies on OTP).
- **`express-rate-limit`**: Rate limits OTP requests to prevent abuse.
- **`cors`**: Enabling cross-origin requests.
- **`dotenv`**: Environment variable management.

## 3. ARCHITECTURE
- **Structure**: It is a monorepo containing two main folders: `client/` (React Frontend) and `server/` (Express Backend).
- **Communication**: The frontend communicates with the backend via a standard **REST API** using JSON over HTTP. There are no WebSockets.
- **Database Connection**: Connected to MongoDB Atlas/Local via Mongoose in [server/src/config/db.js](file:///f:/Projects-internship/TiffinTrack/server/src/config/db.js) and instantiated in [server/src/index.js](file:///f:/Projects-internship/TiffinTrack/server/src/index.js).

**Simple Architecture Diagram:**
```text
  [ PWA / React Client ]
       |         ^
(Axios |         | (JSON Response)
REST)  v         |
 [ Express Node.js Server ]
       |         ^
(Mongo |         | (Mongoose models)
Query) v         |
  [ MongoDB Database ]
```

## 4. FEATURES
- **OTP Authentication**: Phone number login via OTP.
- **Role-based Dashboards**: Distinct flows and layouts for 'Customer' and 'Provider'.
- **Provider Menu Editor**: Providers can specify a daily base meal and extra items.
- **Cutoff Times**: Providers enforce a cutoff time (e.g., 21:00 the day prior). Customers cannot order or cancel after this time.
- **Customer Ordering**: Customers browse providers, join them, and order daily meals/extras.
- **Billing Management**: Monthly bill aggregation. Payments are recorded manually (Cash/UPI/Bank) by users.
- **Delivery Maps**: Interactive map showing customer locations via Leaflet.
- **Multi-language**: Built-in support for English and Malayalam (`en`, [ml](file:///f:/Projects-internship/TiffinTrack/client/public/index.html)).
- **Offline & Installable**: PWA features with offline banner.

## 5. DATABASE DESIGN (MongoDB Models)
- **`User`**: `phone`, `name`, `role` (provider/customer/pending), `language`, `otp`, `otpExpiry`.
- **[Provider](file:///f:/Projects-internship/TiffinTrack/client/src/context/AuthContext.jsx#6-49)**: `userId` (ref User), `businessName`, `address` (lat, lng, text), `deliveryRadius`, `cutoffTime`, `upiId`, `rating`.
- **`Customer`**: `userId` (ref User), `providerIds` (array of Provider refs), `addresses` (array with lat/lng), `permanentInstructions`.
- **`DailyMenu`**: `providerId`, `date`, `baseMeal` (name, price), `extras` (array: name, price, category). Unique per provider+date.
- **`DailyOrder`**: `providerId`, `customerId`, `date`, `baseMealQuantity`, `extras` (price snapshot included), `totalAmount`, `status` (confirmed, preparing, packed, delivered, cancelled).
- **`JoinRequest`**: `customerId`, `providerId`, `status`. Represents customer requesting to join a provider's network.
- **`Payment`**: `providerId`, `customerId`, `amount`, `forMonth`, `mode` (cash/upi), `recordedBy`.

*Relationship flow*: Users are either Customers or Providers. Providers create DailyMenus. Customers send JoinRequests to Providers. Once accepted, Customers place DailyOrders based on DailyMenus, and log Payments for those orders.

## 6. API ENDPOINTS (Examples based on [customers.js](file:///f:/Projects-internship/TiffinTrack/server/src/routes/customers.js) & [auth.js](file:///f:/Projects-internship/TiffinTrack/server/src/routes/auth.js))
- **`POST /api/auth/send-otp`**: Public. Accepts phone number, generates and stores OTP.
- **`POST /api/auth/verify-otp`**: Public. Verifies OTP, clears it, returns JWT.
- **`POST /api/auth/complete-profile`**: Protected. Initial setup for Name, Role, Address.
- **`GET /api/customers/me`**: Protected (customer). Returns full customer profile + populated providers.
- **`POST /api/customers/me/orders`**: Protected (customer). Upserts a daily order. Enforces Provider's cutoff time logic.
- **`GET /api/customers/me/bill?month=YYYY-MM`**: Protected (customer). Aggregates monthly `DailyOrder` totals compared against `Payment` records.
- *(Similar standard CRUD routes exist for Providers, JoinRequests, Payments)*.

## 7. AUTHENTICATION & SECURITY
- **Method**: JWT (JSON Web Tokens) generated upon successful OTP verification.
- **Storage**: JWT is stored in `localStorage` (`tt_token` and `tt_user`) on the frontend via `AuthContext`.
- **Middleware**: 
  - [auth.js](file:///f:/Projects-internship/TiffinTrack/server/src/routes/auth.js): Verifies token signature and checks if user exists & is active. Sets `req.user`.
  - [requireRole.js](file:///f:/Projects-internship/TiffinTrack/server/src/middleware/requireRole.js): Ensures a user is explicitly a 'provider' or 'customer'.
- **Security Measures**: 
  - Use of `express-rate-limit` on the `/send-otp` route to prevent SMS bombing.
  - Price snapshots: Copying item prices into `DailyOrder` at the time of purchase prevents past bills from changing if menu prices change later.

## 8. PWA FEATURES
- **Configured**: Yes, standard Create-React-App PWA setup (`cra-template-pwa`).
- **Files**: [manifest.json](file:///f:/Projects-internship/TiffinTrack/client/public/manifest.json) handles installability, icons, and theme colors. [serviceWorkerRegistration.js](file:///f:/Projects-internship/TiffinTrack/client/src/serviceWorkerRegistration.js) registers the worker.
- **Service Worker ([service-worker.js](file:///f:/Projects-internship/TiffinTrack/client/src/service-worker.js))**: 
  - Uses Google Workbox.
  - Pre-caches application shell (HTML, CSS, JS).
  - Uses `StaleWhileRevalidate` runtime caching strategy specifically for [.png](file:///f:/Projects-internship/TiffinTrack/client/public/logo192.png) image assets.
- **Frontend Fallbacks**: [App.js](file:///f:/Projects-internship/TiffinTrack/client/src/App.js) listens to `online`/`offline` window events and displays an `offline-banner`. App.js also intercepts `beforeinstallprompt` to show a custom Install prompt UI.

## 9. STATE MANAGEMENT (Frontend)
- **Local Application State**: Standard React hooks (`useState`, `useEffect`).
- **Global Auth State**: React Context (`AuthContext` manages `user`, `login`, `logout`).
- **Server Data State**: Managed via `@tanstack/react-query` (handles fetching, caching, and invalidation of API data).

## 10. ERROR HANDLING
- **Backend Catch-All**: At the end of [index.js](file:///f:/Projects-internship/TiffinTrack/server/src/index.js), an `app.use((err, req, res, next))` catches uncaught server errors and returns `500 Internal server error` to prevent crashing. Route-level logic uses `try/catch` and returns contextual HTTP 4XX error responses.
- **Frontend**: API requests likely caught via `.catch()` or React Query's `isError` flags, generally surfaced to via toasts or inline error messages (though the exact UI component wasn't drilled into, this is standard with React Query).

## 11. WHAT IS NOT IMPLEMENTED / LIMITATIONS
- **Real SMS / Notifications**: OTP is currently printed to the dev console (`math.random()` trick in dev mode). No Twilio/SNS integration exists.
- **Payment Gateway**: Real digital payments (Stripe/Razorpay) are **not implemented**. The Payment schema acts as an "IOU" ledger (manual cash/upi logging).
- **Live Location / WebSockets**: Socket.io is **not implemented**. Delivery status updates requires the page to refresh (or React Query to refetch).

## 12. TRICKY OR INTERESTING PARTS
- **Cutoff Time Logic**: Because tiffins require prep, the `isCutoffPassed()` helper strictly blocks Customers from ordering or cancelling (`DELETE /me/orders/:id`) after the Provider's custom deadline (e.g., 9:00 PM the night prior).
- **Price Snapshotting in Orders**: In `POST /me/orders`, when extracting extras, it maps the menu's *current* price onto the order model. This is an excellent database design choice ensuring billing integrity over time.
- **Offline Custom UI**: Hijacking the default Chrome install prompt (`beforeinstallprompt`) via React state to render a styled, branded HTML install prompt inside [App.js](file:///f:/Projects-internship/TiffinTrack/client/src/App.js).
