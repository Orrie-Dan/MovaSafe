# Admin Dashboard - Complete Guide

## 🎯 Overview

A comprehensive web-based admin dashboard for managing the entire Fintech Wallet system.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd admin
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

### 3. Access Dashboard

- **URL**: `http://localhost:5174`
- **Login**: `admin@g2.com` / `admin123`

## 📊 Features

### Dashboard Overview
- **Total Users** - Count of all Wallet Client users
- **Pending KYC** - Users waiting for KYC approval
- **Total Transactions** - All system transactions
- **Fintech Account Balance** - Central bank account balance
- **Recent Activity** - Latest system activities

### User Management
- View all users (Wallet Clients)
- Filter by role
- See wallet balances
- Check KYC verification status
- View registration dates

### Transaction Reports
- View all transactions
- Filter by date range (Today, Week, Month, All Time)
- Track transaction types (Deposit, Withdrawal, Transfer)
- Monitor system activity
- View transaction details

### KYC Verification
- View all pending KYC requests
- Approve KYC submissions
- Reject KYC with reason
- See user details for verification

## 🔐 Authentication

- Only users with `Admin` role can access
- JWT token-based authentication
- Auto-logout on token expiration
- Secure API communication

## 📱 Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/` | Overview statistics |
| Users | `/users` | User management |
| Transactions | `/transactions` | Transaction reports |
| KYC | `/kyc` | KYC verification |
| Fintech Account | `/g2-account` | Fintech Central Bank Account management |

## 🛠️ Admin Actions

### KYC Management
1. Go to **KYC Verification** page
2. View pending requests
3. Click **Approve** or **Reject**
4. Enter rejection reason if rejecting

### User Management
1. Go to **Users** page
2. Filter by role if needed
3. View user details and balances
4. Monitor KYC status

## 📡 API Endpoints Used

- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/users` - All users
- `GET /api/admin/transactions` - All transactions
- `GET /api/kyc/pending` - Pending KYC
- `POST /api/kyc/approve/:userId` - Approve KYC
- `POST /api/kyc/reject/:userId` - Reject KYC
- `GET /api/g2account/summary` - Fintech Account summary

## 🎨 Design Features

- **Dark Sidebar** - Easy navigation
- **Responsive Layout** - Works on all screen sizes
- **Color-Coded Status** - Visual status indicators
- **Quick Actions** - Fast access to common tasks
- **Real-time Data** - Refresh to get latest data

## 🔧 Configuration

### API URL

Default: `http://localhost:3000/api`

To change, create `.env` file:
```
VITE_API_URL=http://your-api-url:3000/api
```

### Port

Default: `5174`

Change in `vite.config.js`:
```javascript
server: {
  port: 5174, // Change this
}
```

## 📦 Build for Production

```bash
npm run build
```

Output will be in `dist/` directory. Deploy to any static hosting service.

## 🚨 Important Notes

1. **Backend Must Be Running** - Dashboard needs backend API
2. **Admin Role Required** - Only admin users can login
3. **CORS Enabled** - Backend allows admin dashboard origin
4. **Token Storage** - JWT stored in localStorage

## 🐛 Troubleshooting

### Can't Login
- Verify backend is running
- Check admin credentials
- Ensure user has Admin role

### No Data Showing
- Check backend API is accessible
- Verify CORS settings
- Check browser console for errors

### API Errors
- Verify backend routes are registered
- Check admin middleware is working
- Review backend logs

---

**Ready to use!** Start the admin dashboard and manage your wallet system.
