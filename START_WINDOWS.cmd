@echo off
cd /d "%~dp0"
echo ApnaCloud local pilot - ensure Node.js and MongoDB are installed and MongoDB is running.
call npm run setup
if errorlevel 1 goto error
call npm run install:all
if errorlevel 1 goto error
call npm run build
if errorlevel 1 goto error
echo Open http://localhost:5000 after the server says ready.
call npm start
if errorlevel 1 goto error
goto end
:error
echo Setup stopped. Review the error above and README.md.
:end
pause
