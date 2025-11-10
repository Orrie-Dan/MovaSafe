# Fintech Digital Wallet System

A secure digital wallet system for peer-to-peer money transfers.

## Features

- **User Management**: Wallet Client and Admin roles
- **Wallet Operations**: Deposit, Withdraw, P2P Transfer
- **Transaction History**: Complete audit trail
- **KYC Verification**: Identity verification for enhanced security
- **Transaction PIN**: Optional PIN for secure transactions

## Project Structure

```
Wallet/
├── backend/              # Node.js/Express API
│   ├── database/        # Database schema and connection
│   ├── middleware/      # Authentication middleware
│   ├── routes/          # API routes
│   ├── utils/           # Utility functions
│   └── server.js        # Express server
├── mobile/              # Expo React Native app
│   ├── src/
│   │   ├── screens/     # Mobile app screens
│   │   ├── services/    # API services
│   │   ├── context/     # React context
│   │   └── config.js    # Configuration
│   └── App.js           # Main app component
└── README.md
```

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (running on port 5433)
- npm or yarn
- Expo CLI (for mobile app)

## Database Setup

1. **Create the database:**
   ```sql
   CREATE DATABASE wallet;
   ```

2. **Update database credentials** in `backend/.env`:
   ```
   DB_HOST=localhost
   DB_PORT=5433
   DB_NAME=wallet
   DB_USER=postgres
   DB_PASSWORD=Mustaf@123
   ```

3. **Run migrations:**
   ```bash
   cd backend
   npm install
   npm run migrate
   ```

   This will:
   - Create all tables
   - Set up indexes
   - Create a default admin user (admin@g2.com / admin123)

## Backend Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**
   - Copy `.env.example` to `.env` (already done)
   - Update `JWT_SECRET` for production

3. **Start the server:**
   ```bash
   npm start        # Production
   npm run dev      # Development (with nodemon)
   ```

   Server will run on `http://localhost:3000`

## Mobile App Setup

1. **Install dependencies:**
   ```bash
   cd mobile
   npm install
   ```

2. **Configure API URL:**
   - Open `mobile/src/config.js`
   - Update `API_BASE_URL` if needed
   - For physical device testing, use your computer's IP address instead of `localhost`

3. **Start Expo:**
   ```bash
   npm start
   ```

   Then:
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on your phone

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Wallet
- `GET /api/wallet/balance` - Get wallet balance
- `POST /api/wallet/deposit` - Deposit funds
- `POST /api/wallet/transfer` - P2P transfer
- `POST /api/wallet/withdraw` - Withdraw funds
- `GET /api/wallet/transactions` - Transaction history

### Wallet (Additional)
- `GET /api/wallet/search-users` - Search users by name, email, or phone

## Security Features

- JWT authentication
- Password hashing (bcrypt)
- Transaction PIN (optional)
- KYC verification status
- Complete audit trail (wallet_logs)
- Role-based access control

## Testing

### Default Admin Account
- Email: `admin@g2.com`
- Password: `admin123`

### Test Users
Create test users through the registration API or mobile app.

## Production Deployment

### Backend
1. Set `NODE_ENV=production` in `.env`
2. Use a strong `JWT_SECRET`
3. Configure proper CORS settings
4. Set up SSL/HTTPS
5. Use environment-specific database credentials

### Mobile App
1. Update `API_BASE_URL` in `src/config.js` to production URL
2. Build with EAS or Expo CLI
3. Publish to App Store / Google Play

## Payment Gateway Integration

Currently, deposit/withdrawal are simulated. To integrate with real payment gateways:

1. **MTN Mobile Money**: Integrate MTN MoMo API
2. **Airtel Money**: Integrate Airtel Money API
3. **Bank Integration**: Use bank APIs for direct bank transfers

Update the deposit and withdrawal endpoints in `backend/routes/wallet.js`.

## Admin Features

Admin users can:
- View all users
- Manage KYC verifications
- Manage Fintech Central Bank Account
- View transaction history and reports
- Monitor all system transactions

(Admin dashboard available as a separate web interface)

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check credentials in `.env`
- Ensure database `wallet` exists
- Check firewall settings

### Mobile App Connection Issues
- Use computer's IP address instead of `localhost` for physical devices
- Ensure backend server is running
- Check CORS settings in backend
- Verify API_BASE_URL in `mobile/src/config.js`

### Migration Errors
- Ensure PostgreSQL user has proper permissions
- Check for existing tables (drop if needed)
- Verify database name matches `.env` configuration

## License

ISC

## Support

For issues or questions, please check the codebase or create an issue.
