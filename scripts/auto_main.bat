REM @echo off
cd /d "%~dp0.." || exit /b 1
call .venv\Scripts\activate || exit /b 1
python -m src.vtc.auto_main
cmd /k