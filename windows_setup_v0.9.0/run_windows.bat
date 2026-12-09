@echo off
setlocal
cd /d "%~dp0"

if exist "%~dp0AFMQuickViewer.exe" (
  "%~dp0AFMQuickViewer.exe"
  goto :end
)

where py >nul 2>nul
if %errorlevel%==0 (
  py launch_windows.py
) else (
  python launch_windows.py
)

if %errorlevel% neq 0 (
  echo.
  echo Failed to start AFM Quick Viewer.
  echo Check whether Python 3 is installed or build the portable EXE package first.
  pause
)

:end
endlocal
