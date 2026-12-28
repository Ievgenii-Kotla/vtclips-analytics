@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
set "compose=docker compose -p vtc-test -f compose.test.yaml"

for /f %%i in ('%compose% ps -aq') do (
    echo The vtc-test project already has containers. Check them before starting another run. 1>&2
    exit /b 1
)

%compose% build || exit /b 1
%compose% run --rm -T tests %*
set "result=%errorlevel%"

%compose% down
if errorlevel 1 (
    echo Test cleanup failed. Check the vtc-test project. 1>&2
    if "%result%"=="0" exit /b 1
)
exit /b %result%
