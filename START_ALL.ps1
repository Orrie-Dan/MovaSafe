# G2 Wallet System - Start All Services

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " G2 Wallet System - Starting All Services" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/3] Starting Backend Server..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm start"
Start-Sleep -Seconds 3

Write-Host "[2/3] Starting Mobile App..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\mobile'; npm start"
Start-Sleep -Seconds 2

Write-Host "[3/3] Starting Admin Dashboard..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\admin'; npm run dev"
Start-Sleep -Seconds 2

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " All services starting!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend: http://localhost:3000/api" -ForegroundColor White
Write-Host "Admin: http://localhost:5174" -ForegroundColor White
Write-Host "Mobile: Scan QR code in Expo Go" -ForegroundColor White
Write-Host ""
Write-Host "Check the 3 terminal windows that opened!" -ForegroundColor Cyan
Write-Host ""
