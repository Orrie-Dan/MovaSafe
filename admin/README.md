# G2 Wallet Admin Dashboard

Web-based admin dashboard for managing the G2 Digital Wallet system.

## Features

- ✅ **Dashboard** - Overview statistics and quick actions
- ✅ **User Management** - View all users, filter by role, see KYC status
- ✅ **Transaction Reports** - View all transactions and commission reports
- ✅ **KYC Verification** - Approve/reject KYC submissions

## Setup

1. **Install dependencies:**
   ```bash
   cd admin
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Access dashboard:**
   - Open browser: `http://localhost:5174`
   - Login with: `admin@g2.com` / `admin123`

## Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Configuration

The dashboard connects to the backend API at `http://localhost:3000/api` by default.

To change the API URL, create a `.env` file:
```
VITE_API_URL=http://your-api-url:3000/api
```

## Pages

- **Dashboard** (`/`) - Overview and statistics
- **Users** (`/users`) - User management
- **Transactions** (`/transactions`) - Transaction history and reports
- **KYC** (`/kyc`) - KYC verification requests
- **G2 Central Account** (`/g2account`) - G2 Central Bank Account management

## Tech Stack

- React 18
- Vite
- React Router
- Axios
- CSS (no framework - lightweight)
