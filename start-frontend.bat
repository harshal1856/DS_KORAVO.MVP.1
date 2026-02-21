@echo off
echo.
echo ========================================
echo   Starting KORAVO Frontend
echo ========================================
echo.

if not exist node_modules (
    echo Installing dependencies...
    npm install
)

echo.
echo Starting Next.js...
npm run dev
