@echo off
echo ========================================
echo  G2 Wallet System - Starting All Services
echo ========================================
echo.

echo [1/3] Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak > nul

echo [2/3] Starting Mobile App...
start "Mobile App" cmd /k "cd mobile && npm start"
timeout /t 2 /nobreak > nul

echo [3/3] Starting Admin Dashboard...
start "Admin Dashboard" cmd /k "cd admin && npm run dev"
timeout /t 2 /nobreak > nul

echo.
echo ========================================
echo  All services starting!
echo ========================================
echo.
echo Backend: http://localhost:3000/api
echo Admin: http://localhost:5174
echo Mobile: Scan QR code in Expo Go
echo.
echo Press any key to exit...
pause > nul
