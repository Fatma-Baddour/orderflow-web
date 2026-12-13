# OrderFlow Web — Storefront & Inventory Admin UI

A modern **React + TypeScript + Tailwind CSS** web application built as the frontend for **[OrderFlow API](https://github.com/Fatma-Baddour/orderflow-api-)** (NestJS + Express + Prisma).

## Features

- **Product Catalog:** Debounced search, category filters, stock-availability toggle, sorting, and server-side pagination (`GET /products`).
- **Role-Based Authentication:** JWT login/registration, persistent session hydration (`GET /auth/me`), and role-protected routes (`CUSTOMER` vs `ADMIN`).
- **Cart & Idempotent Checkout:** Persistent shopping cart capped at live stock levels, displaying and transmitting a unique `Idempotency-Key` header (`POST /orders`) to prevent duplicate orders on retries.
- **Order Lifecycle Tracking:** Filter orders by status and cancel `PENDING` orders to restore inventory atomically (`PATCH /orders/:id/cancel`).
- **Admin Operations Dashboard:** KPI cards, product creation, quick stock adjustments, soft-deactivation, and state-machine-driven order fulfillment (`PENDING` → `CONFIRMED` → `SHIPPED` → `DELIVERED` / `CANCELLED`).

## Local Development

### 1. Start the Backend (`orderflow-api`)
Ensure the NestJS backend is running on `http://localhost:3000` (see `orderflow-api/README.md`).

### 2. Install & Run Frontend
```bash
npm install
cp .env.example .env
npm run dev
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Open `http://localhost:5173`.

### 3. Production Build Check
```bash
npm run build
```

## Deploying to Vercel

1. Push this repository (`orderflow-web`) to GitHub.
2. Import the repository in **Vercel**.
3. Set the Environment Variable in Vercel Project Settings:
   - `VITE_API_URL` = `<your-deployed-orderflow-api-url>/api/v1`
4. Deploy (`vercel.json` handles client-side React Router rewrites automatically).
