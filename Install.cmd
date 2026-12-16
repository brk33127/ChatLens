@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || (
 echo Node.js 22 or later is required. See README.md.
 pause
 exit /b 1
)
node.exe setup.cjs
set "RESULT=%ERRORLEVEL%"
pause
exit /b %RESULT%
