@echo off
chcp 65001 >nul
REM Reconstruit Zero Chichi Admin (dist-admin) puis redeploie le worker zc-admin sur Cloudflare.
REM Les secrets deja en place sur Cloudflare (ADMIN_CODE, cles API...) sont conserves.
cd /d "%~dp0"
echo === 1/2 Construction de l'admin ===
call npx vite build -c vite.admin.config.js
if errorlevel 1 goto erreur
echo.
echo === 2/2 Deploiement de zc-admin sur Cloudflare ===
cd worker-admin
call npx wrangler deploy
if errorlevel 1 goto erreur
echo.
echo === Termine : zc-admin est a jour ===
pause
exit /b 0
:erreur
echo.
echo === ECHEC : voir le message ci-dessus ===
pause
exit /b 1
