# Finance Data Processing and Access Control Backend

A production-quality REST API for a finance dashboard system, built with **Node.js**, **Express**, and **MongoDB**. Features role-based access control, JWT authentication, financial record management, analytics APIs, input validation, and full Swagger documentation.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup and Installation](#setup-and-installation)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [Running Tests](#running-tests)
- [Role Model and Access Control](#role-model-and-access-control)
- [API Reference](#api-reference)
  - [Auth](#auth-endpoints)
  - [Users](#user-endpoints-admin-only)
  - [Transactions](#transaction-endpoints)
  - [Dashboard](#dashboard-endpoints)
- [Data Models](#data-models)
- [Assumptions and Design Decisions](#assumptions-and-design-decisions)

---

## Tech Stack

| Concern            | Choice                              |
|--------------------|-------------------------------------|
| Runtime            | Node.js                             |
| Framework          | Express.js                          |
| Database           | MongoDB (via Mongoose ODM)          |
| Authentication     | JSON Web Tokens (JWT)               |
| Password Hashing   | bcryptjs                            |
| Validation         | express-validator                   |
| API Documentation  | Swagger UI (swagger-jsdoc)          |
| Testing            | Jest + Supertest (unit, mocked)     |

---

## Project Structure

```
finance-backend/
├── config/
│   ├── db.js              # MongoDB connection
│   └── swagger.js         # Swagger/OpenAPI config
├── src/
│   ├── app.js             # Express app entry point
│   ├── models/
│   │   ├── User.js        # User schema (roles, status, password hashing)
│   │   └── Transaction.js # Financial record schema
│   ├── controllers/
│   │   ├── authController.js        # Register, login, getMe
│   │   ├── userController.js        # Admin user management
│   │   ├── transactionController.js # Financial record CRUD
│   │   └── dashboardController.js   # Analytics and summaries
│   ├── middleware/
│   │   ├── auth.js        # JWT authentication + role authorization
│   │   └── validate.js    # express-validator rule sets
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── transactionRoutes.js
│   │   └── dashboardRoutes.js
│   ├── utils/
│   │   ├── token.js       # JWT generation helper
│   │   └── pagination.js  # Pagination builder helpers
│   └── tests/
│       ├── auth.test.js
│       ├── transactions.test.js
│       ├── dashboard.test.js
│       └── users.test.js
├── .env.example
├── package.json
└── README.md
```

---

## Setup and Installation

### Prerequisites

- Node.js v18+
- MongoDB (local instance or MongoDB Atlas connection string)

### Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd finance-backend

# 2. Install dependencies
npm install


# 3. Start the server
npm run dev
```

---

## Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/finance_db
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

| Variable       | Description                              | Default     |
|----------------|------------------------------------------|-------------|
| `PORT`         | Port the server listens on               | `3000`      |
| `MONGO_URI`    | MongoDB connection string                | required    |
| `JWT_SECRET`   | Secret key for signing JWTs              | required    |
| `JWT_EXPIRES_IN` | JWT expiry duration                   | `7d`        |
| `NODE_ENV`     | Environment (`development`/`production`) | `development` |

---

## Running the Server

```bash
# Development (with auto-reload via nodemon)
npm run dev

# Production
npm start
```

Once started:
- **API base URL:** `http://localhost:3000/api`
- **Swagger UI docs:** `http://localhost:3000/api-docs`
- **Health check:** `http://localhost:3000/health`

---

## Running Tests

```bash
npm test
```

Tests use **Jest with full mocking** (no database connection required). All 33 tests across 4 suites cover:

- Auth: register, login, duplicate email, inactive account, invalid credentials
- Transactions: CRUD, role enforcement, filtering, pagination edge cases
- Dashboard: summary totals, date filtering, monthly trends, recent activity
- Users: list, update role/status, delete, self-deletion guard

---

## Role Model and Access Control

Three roles are supported, with clearly enforced permissions:

| Action                         | Viewer | Analyst | Admin |
|-------------------------------|:------:|:-------:|:-----:|
| Login / view own profile       | ✅     | ✅      | ✅    |
| View transactions              | ❌     | ✅      | ✅    |
| View dashboard / analytics     | ❌     | ✅      | ✅    |
| Create / update / delete txns  | ❌     | ❌      | ✅    |
| Manage users                   | ❌     | ❌      | ✅    |

Access control is enforced via two middleware functions in `src/middleware/auth.js`:

- `authenticate` — verifies the JWT and attaches the user to `req.user`
- `authorize(...roles)` — checks `req.user.role` against the allowed roles list; returns `403` if not permitted

---

## API Reference

> All protected routes require the `Authorization: Bearer <token>` header.

### Auth Endpoints

| Method | Endpoint           | Access  | Description                      |
|--------|--------------------|---------|----------------------------------|
| POST   | `/api/auth/register` | Public | Register a new user              |
| POST   | `/api/auth/login`    | Public | Login and receive JWT token      |
| GET    | `/api/auth/me`       | Any     | Get own profile                  |

**Register request body:**
```json
{
  "name": "Alice Smith",
  "email": "alice@example.com",
  "password": "secret123",
  "role": "admin"
}
```

**Login response:**
```json
{
  "success": true,
  "token": "<jwt>",
  "user": { "_id": "...", "name": "Alice", "role": "admin", "status": "active" }
}
```

---

### User Endpoints (Admin only)

| Method | Endpoint         | Description                       |
|--------|------------------|-----------------------------------|
| GET    | `/api/users`     | List all users (paginated)        |
| GET    | `/api/users/:id` | Get a single user                 |
| PATCH  | `/api/users/:id` | Update user name, role, or status |
| DELETE | `/api/users/:id` | Delete a user                     |

**Query params for GET /api/users:**
- `role` — filter by role (`viewer`, `analyst`, `admin`)
- `status` — filter by status (`active`, `inactive`)
- `page`, `limit` — pagination (default: page=1, limit=10)

**PATCH request body** (all fields optional):
```json
{
  "name": "Bob Updated",
  "role": "analyst",
  "status": "inactive"
}
```

---

### Transaction Endpoints

| Method | Endpoint               | Access           | Description                          |
|--------|------------------------|------------------|--------------------------------------|
| GET    | `/api/transactions`    | Analyst, Admin   | List transactions (filtered, paged)  |
| GET    | `/api/transactions/:id`| Analyst, Admin   | Get single transaction               |
| POST   | `/api/transactions`    | Admin only       | Create a new transaction             |
| PATCH  | `/api/transactions/:id`| Admin only       | Update a transaction                 |
| DELETE | `/api/transactions/:id`| Admin only       | Delete a transaction                 |

**Query params for GET /api/transactions:**
- `type` — `income` or `expense`
- `category` — e.g. `salary`, `food`, `rent`
- `startDate` / `endDate` — ISO 8601 date range filter
- `page`, `limit` — pagination

**POST request body:**
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "salary",
  "date": "2024-03-15",
  "notes": "March salary payment"
}
```

**Supported categories:**
`salary`, `freelance`, `investment`, `rent`, `utilities`, `food`, `transport`, `healthcare`, `education`, `entertainment`, `other`

---

### Dashboard Endpoints

| Method | Endpoint                    | Access           | Description                        |
|--------|-----------------------------|------------------|------------------------------------|
| GET    | `/api/dashboard/summary`    | Analyst, Admin   | Totals, net balance, category breakdown |
| GET    | `/api/dashboard/trends`     | Analyst, Admin   | Monthly income vs expense trends   |
| GET    | `/api/dashboard/recent`     | Analyst, Admin   | Recent transaction activity        |

**GET /api/dashboard/summary** — optional `startDate` / `endDate` filters

Sample response:
```json
{
  "success": true,
  "data": {
    "totalIncome": 8000,
    "totalExpenses": 1600,
    "netBalance": 6400,
    "incomeCount": 2,
    "expenseCount": 2,
    "categoryBreakdown": [
      { "type": "income", "category": "salary", "total": 5000, "count": 1 }
    ]
  }
}
```

**GET /api/dashboard/trends** — optional `year` query param

Sample response:
```json
{
  "success": true,
  "data": [
    { "month": "2024-01", "income": 5000, "expense": 1200, "netBalance": 3800 },
    { "month": "2024-02", "income": 3000, "expense": 400,  "netBalance": 2600 }
  ]
}
```

**GET /api/dashboard/recent** — optional `limit` (default 10, max 50)

---

## Data Models

### User

| Field       | Type     | Constraints                          |
|-------------|----------|--------------------------------------|
| `name`      | String   | Required, min 2 chars                |
| `email`     | String   | Required, unique, valid email        |
| `password`  | String   | Required, min 6 chars, hashed (bcrypt) |
| `role`      | String   | `viewer` / `analyst` / `admin`       |
| `status`    | String   | `active` / `inactive`                |
| `createdAt` | Date     | Auto-managed by Mongoose             |

### Transaction

| Field       | Type     | Constraints                                      |
|-------------|----------|--------------------------------------------------|
| `amount`    | Number   | Required, > 0                                    |
| `type`      | String   | `income` or `expense`                            |
| `category`  | String   | One of 11 defined categories                     |
| `date`      | Date     | Required, defaults to now                        |
| `notes`     | String   | Optional, max 500 chars                          |
| `createdBy` | ObjectId | Ref to User, set automatically from JWT          |
| `createdAt` | Date     | Auto-managed by Mongoose                         |

---

## Assumptions and Design Decisions

**Role assignment on register:** Any role can be assigned at registration time. In a real system, only admins would be able to assign elevated roles — this is acceptable for the assessment scope and noted here.

**No soft delete:** Records are hard-deleted. Soft delete (e.g. an `isDeleted` flag) could be added as an enhancement.

**Transaction ownership:** The `createdBy` field on each transaction is set from the JWT, not the request body, preventing spoofing.

**Pagination defaults:** Page defaults to `1`, limit defaults to `10`, max limit is `100`. All list endpoints return a `pagination` metadata object.

**Unit tests with mocks:** Tests mock the Mongoose model layer so they run without a real MongoDB instance. This keeps tests fast, isolated, and portable — suitable for CI environments.

**Passwords never returned:** The `password` field is excluded from all API responses via `select: false` on the schema and a `toJSON` override on the User model.

**Stateless auth:** No session store is used. Token revocation is not supported — in production, a token blacklist or short expiry with refresh tokens would be used.

**MongoDB indexes:** The Transaction model has indexes on `date`, `type + category`, and `createdBy` to support efficient filtering and aggregation queries.
