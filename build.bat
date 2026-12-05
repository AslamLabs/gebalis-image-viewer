@echo off
setlocal
cd /d "%~dp0"

echo Building host...
dotnet build host\GebalisImageViewer.csproj -c Release -o pkg\GebalisImageViewer
if errorlevel 1 goto :fail

echo Staging the interface...
if exist pkg\GebalisImageViewer\app rmdir /s /q pkg\GebalisImageViewer\app
xcopy /e /i /y app pkg\GebalisImageViewer\app >nul
if errorlevel 1 goto :fail

echo Building the installer...
makensis setup\GebalisImageViewer.nsi
if errorlevel 1 goto :fail

echo.
echo Done: setup\GebalisImageViewer-Setup.exe
goto :eof

:fail
echo Build failed.
exit /b 1
