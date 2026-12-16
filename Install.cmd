@echo off
setlocal
cd /d "%~dp0"
set "REGKEY=HKCU\Software\Google\Chrome\NativeMessagingHosts\local.whatsapp_reader.read"
where node.exe >nul || goto error
where codex >nul || goto error
reg query "%REGKEY%" >nul 2>&1 && goto conflict
call codex mcp get whatsapp_reader >nul 2>&1 && goto conflict
for /f "delims=" %%i in ('node -p "process.execPath"') do set "NODEBIN=%%i"
if not defined NODEBIN goto error
if exist secret.json goto conflict
node test-recent.cjs || goto error
node test-bridge.cjs || goto error
node setup.cjs || goto error
reg add "%REGKEY%" /ve /t REG_SZ /d "%CD%\host.json" || goto error
call codex mcp add whatsapp_reader -- "%NODEBIN%" "%CD%\bridge.cjs"
if errorlevel 1 (
 reg delete "%REGKEY%" /ve /f
 goto error
)
echo Setup complete. Load this unpacked folder in Chrome developer mode:
echo "%CD%\chrome"
echo Restart Codex.
pause
exit /b 0
:conflict
echo Existing installation detected. No changes made.
pause
exit /b 1
:error
echo Setup failed. See README.md.
pause
exit /b 1
