# Backend (BE) - ShopHub API

This is the Express + TypeScript + MongoDB backend for the e-commerce task project.

## Prerequisites

- Node.js 18+ (recommended)
- npm 9+
- MongoDB running locally

## Environment Setup

Create `BE/.env` with:

- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/ecommerce_app`
- `JWT_SECRET=your_secure_secret`

## Install Dependencies

From project root:

- `npm install`

Or only for BE:

- `npm install -w BE`

## Run Backend

From project root:

- `npm run dev -w BE`

Default API base URL:

- `http://localhost:5000`

## Seed Data (Important for Review)

Run:

- `npm run seed -w BE`

This creates demo users and products for testing.

## Demo Credentials (after seed)

- Admin: `admin@example.com` / `Password123!`
- Seller: `seller@example.com` / `Password123!`
- Customer: `customer@example.com` / `Password123!`

## Quality Checks

- Lint: `npm run lint -w BE`
- Typecheck: `npm run typecheck -w BE`
- Build: `npm run build -w BE`

