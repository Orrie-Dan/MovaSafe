# 🚀 Run All Services - Complete Guide

## ✅ Backend Server (Already Starting!)

The backend server is starting in the background...

**Status:** Check if running:
```bash
curl http://localhost:3000/api/health
```

---

## 📱 Step 1: Start Mobile App

**Open a NEW terminal** and run:

```bash
cd mobile
npm start
```

**Then:**
- Scan QR code with **Expo Go** app on your phone
- Or press `w` to open in web browser
- Or press `a` for Android emulator
- Or press `i` for iOS simulator

**Important:** Make sure your phone and computer are on the **same Wi-Fi network**!

---

## 🖥️ Step 2: Start Admin Dashboard

**Open ANOTHER NEW terminal** and run:

```bash
cd admin
npm run dev
```

**Then open browser:**
- URL: `http://localhost:5174`
- Login: `admin@g2.com` / `admin123`

---

## ✅ Verify Everything is Running

| Service | URL | How to Check |
|---------|-----|--------------|
| **Backend** | `http://localhost:3000/api` | `curl http://localhost:3000/api/health` |
| **Admin Dashboard** | `http://localhost:5174` | Open in browser |
| **Mobile App** | Expo Go (QR code) | Scan QR code |

---

## 🎯 Quick Test

### Test Backend
Open browser: `http://localhost:3000/api/health`
Should see: `{"status":"OK","message":"Wallet API is running"}`

### Test Admin Dashboard
1. Open `http://localhost:5174`
2. Login: `admin@g2.com` / `admin123`
3. Should see dashboard

### Test Mobile App
1. Register a new user
2. Try logging in
3. Check balance loads

---

## 📋 All Running Services

You should have **3 terminals** running:

1. **Terminal 1:** Backend (`cd backend && npm start`)
2. **Terminal 2:** Mobile App (`cd mobile && npm start`)
3. **Terminal 3:** Admin Dashboard (`cd admin && npm run dev`)

---

## 🔧 Troubleshooting

### Backend Not Starting?
- Check PostgreSQL is running
- Verify `.env` file exists with correct credentials
- Check port 3000 is not in use

### Mobile App Can't Connect?
- Update IP in `mobile/src/config.js`
- Ensure phone and computer on same Wi-Fi
- Check firewall allows port 3000

### Admin Dashboard Won't Load?
- Ensure backend is running first
- Check browser console for errors

---

**All systems ready! Start mobile app and admin dashboard now!** 🎉
