@echo off
setlocal
cd /d "%~dp0"
set WIN_PKG_VERSION=v0.9.0
set OUT_DIR=%CD%\dist\AFMQuickViewer_Windows

echo AFM Quick Viewer Windows Package %WIN_PKG_VERSION%
echo.

if not exist "%CD%\app_payload\viewer_server.py" goto :payload_missing
if not exist "%CD%\app_payload\viewer_static\index.html" goto :payload_missing

echo [1/4] Checking PyInstaller...
if defined AFM_BUILD_PYTHON (
  set "PY_CMD=%AFM_BUILD_PYTHON%"
) else (
  where py >nul 2>nul
  if errorlevel 1 (
    set PY_CMD=python
  ) else (
    set PY_CMD=py
  )
)
%PY_CMD% --version >nul 2>nul
if errorlevel 1 goto :python_missing
%PY_CMD% -m pip show pyinstaller >nul 2>nul
if errorlevel 1 (
  echo PyInstaller is not installed. Installing now...
  %PY_CMD% -m pip install pyinstaller
  if errorlevel 1 goto :install_failed
)

echo.
echo [2/4] Building launcher...
%PY_CMD% -m PyInstaller --noconfirm --onefile --console --name AFMQuickViewer launch_windows.py
if %errorlevel% neq 0 goto :build_failed

echo.
echo [3/4] Building bundled server...
%PY_CMD% -m PyInstaller --noconfirm --onefile --console --name AFMQuickViewerServer viewer_server.py
if %errorlevel% neq 0 goto :build_failed

echo.
echo [4/4] Assembling portable package...
if exist "%OUT_DIR%" rmdir /s /q "%OUT_DIR%"
mkdir "%OUT_DIR%"
mkdir "%OUT_DIR%\app_payload"
xcopy /E /I /Y "%CD%\app_payload" "%OUT_DIR%\app_payload" >nul
copy /Y "%CD%\dist\AFMQuickViewer.exe" "%OUT_DIR%\AFMQuickViewer.exe" >nul
copy /Y "%CD%\dist\AFMQuickViewerServer.exe" "%OUT_DIR%\AFMQuickViewerServer.exe" >nul
copy /Y "%CD%\run_windows.bat" "%OUT_DIR%\run_windows.bat" >nul
copy /Y "%CD%\README.md" "%OUT_DIR%\README.md" >nul
copy /Y "%CD%\VERSION.txt" "%OUT_DIR%\VERSION.txt" >nul

echo.
echo Cleaning intermediate build outputs...
if exist "%CD%\dist\AFMQuickViewer.exe" del /q "%CD%\dist\AFMQuickViewer.exe"
if exist "%CD%\dist\AFMQuickViewerServer.exe" del /q "%CD%\dist\AFMQuickViewerServer.exe"
if exist "%CD%\build" rmdir /s /q "%CD%\build"
if exist "%CD%\AFMQuickViewer.spec" del /q "%CD%\AFMQuickViewer.spec"
if exist "%CD%\AFMQuickViewerServer.spec" del /q "%CD%\AFMQuickViewerServer.spec"

echo.
echo Build completed.
echo Final output:
echo %OUT_DIR%
echo.
echo Keep the files inside %OUT_DIR% together.
if not defined AFM_BUILD_NO_PAUSE pause
endlocal
exit /b 0

:payload_missing
echo.
echo app_payload is incomplete.
echo Expected:
echo %CD%\app_payload\viewer_server.py
echo %CD%\app_payload\viewer_static\index.html
if not defined AFM_BUILD_NO_PAUSE pause
endlocal
exit /b 1

:python_missing
echo.
echo Python was not found in PATH.
echo Install Python 3 first, then run this file again.
if not defined AFM_BUILD_NO_PAUSE pause
endlocal
exit /b 1

:install_failed
echo.
echo Failed to install PyInstaller.
echo Try installing manually:
echo py -m pip install pyinstaller
if not defined AFM_BUILD_NO_PAUSE pause
endlocal
exit /b 1

:build_failed
echo.
echo Build failed.
echo Review the messages above for details.
if not defined AFM_BUILD_NO_PAUSE pause
endlocal
exit /b 1
