# G2 Wallet Mobile App

Expo React Native mobile application for the G2 Digital Wallet system.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API URL:**
   - Open `src/config.js`
   - Update `API_BASE_URL` with your backend URL
   - For physical device: use your computer's IP (e.g., `http://192.168.1.100:3000/api`)

3. **Start Expo:**
   ```bash
   npm start
   ```

4. **Run on device:**
   - iOS: Press `i` or scan QR code with Expo Go
   - Android: Press `a` or scan QR code with Expo Go
   - Physical device: Scan QR code with Expo Go app

## Features

- User authentication (Register/Login)
- Wallet management (Balance, Deposit, Withdraw, Transfer)
- Job management (Create, Browse, Accept, Complete, Approve)
- Transaction history
- Profile management

## Project Structure

```
src/
├── screens/          # All app screens
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   ├── HomeScreen.js
│   ├── WalletScreen.js
│   ├── JobsScreen.js
│   ├── TransactionsScreen.js
│   ├── ProfileScreen.js
│   ├── DepositScreen.js
│   ├── TransferScreen.js
│   ├── WithdrawScreen.js
│   ├── CreateJobScreen.js
│   └── JobDetailsScreen.js
├── services/         # API services
│   └── api.js
├── context/          # React context
│   └── AuthContext.js
└── config.js         # Configuration
```

## Configuration

### API Base URL

Update `src/config.js`:
```javascript
export const API_BASE_URL = 'http://YOUR_IP:3000/api';
```

### For Physical Device Testing

1. Find your computer's IP address:
   - Windows: `ipconfig`
   - Mac/Linux: `ifconfig`

2. Update `src/config.js` with the IP address

3. Ensure your phone and computer are on the same network

4. Make sure backend CORS allows your IP

## Building for Production

### Using Expo

```bash
# Install EAS CLI
npm install -g eas-cli

# Configure
eas build:configure

# Build
eas build --platform android
eas build --platform ios
```

### Using Expo CLI

```bash
expo build:android
expo build:ios
```

## Troubleshooting

### Connection Issues
- Verify backend is running
- Check API_BASE_URL in `src/config.js`
- Ensure phone and computer are on same network
- Check backend CORS settings

### Expo Issues
- Clear cache: `expo start -c`
- Reset Metro bundler: `npm start -- --reset-cache`
- Reinstall dependencies: `rm -rf node_modules && npm install`
