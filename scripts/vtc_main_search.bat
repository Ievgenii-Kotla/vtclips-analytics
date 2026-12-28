REM @echo off
cd /d "%~dp0.." || exit /b 1
call .venv\Scripts\activate || exit /b 1
python -m src.vtc.vtc_main keyword -r -1 -pr 0 1 100 -esd "2025-05-26 00:00:00+00:00"
cmd /k