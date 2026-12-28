REM @echo off
cd /d "%~dp0.." || exit /b 1
call .venv\Scripts\activate || exit /b 1
python -m src.vtc.vtc_main playlist -r -1 -ot
cmd /k