@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   找不到 Node.js。
  echo   請先前往 https://nodejs.org/ 下載並安裝 Node.js LTS（18 以上版本），
  echo   安裝完成後再重新雙擊這個檔案。
  echo.
  pause
  exit /b 1
)

echo.
echo   正在啟動「失焦放映室 · UNFOCUS」...
echo   2 秒後會自動開啟瀏覽器：http://localhost:3000
echo   （關閉這個黑視窗就會停止網站）
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
node server.js
echo.
pause
