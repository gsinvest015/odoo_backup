@echo off
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion

goto :main

:require_file
if exist %~1 exit /b 0
echo [ERROR] Missing %~2 at %~1
exit /b 1

:resolve_uv
echo [1/8] Resolving Python toolchain...
set "UV_EXE=%USERPROFILE%\.local\bin\uv.exe"
if exist "!UV_EXE!" (
    echo         Using uv: !UV_EXE!
    exit /b 0
)
for /f "delims=" %%I in ('where uv 2^>nul') do (
    set "UV_EXE=%%I"
    goto :resolve_uv_done
)
:resolve_uv_done
if defined UV_EXE (
    echo         Using uv: !UV_EXE!
    exit /b 0
)
if exist "%PYTHON_EXE%" (
    echo         uv not found. Reusing existing virtualenv.
    exit /b 0
)
echo [ERROR] uv not found and no existing .venv is available.
echo        Install uv or create .venv first.
exit /b 1

:ensure_venv
echo [2/8] Ensuring virtual environment...
if exist "%PYTHON_EXE%" (
    echo         Existing venv found.
    exit /b 0
)
if not defined UV_EXE (
    echo [ERROR] Cannot create .venv without uv.
    exit /b 1
)
"%UV_EXE%" venv --python 3.12 "%VENV_DIR%"
if errorlevel 1 (
    echo [ERROR] Failed to create virtual environment with uv.
    exit /b 1
)
exit /b 0

:ensure_packaging
echo [3/8] Ensuring pip and build tools...
if defined UV_EXE (
    "%UV_EXE%" pip install --python "%PYTHON_EXE%" --upgrade setuptools wheel
) else (
    "%PYTHON_EXE%" -m ensurepip --upgrade >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Failed to bootstrap pip.
        exit /b 1
    )
    "%PYTHON_EXE%" -m pip install --upgrade setuptools wheel
)
if errorlevel 1 (
    echo [ERROR] Failed to install setuptools and wheel.
    exit /b 1
)
exit /b 0

:install_python_deps
echo [4/8] Installing Python dependencies...
if defined UV_EXE (
    "%UV_EXE%" pip install --python "%PYTHON_EXE%" -r "%REQ_FILE%"
) else (
    "%PYTHON_EXE%" -m pip install -r "%REQ_FILE%"
)
if errorlevel 1 (
    echo [ERROR] Failed to install requirements.
    exit /b 1
)
exit /b 0

:write_odoo_conf
echo [5/8] Writing Odoo configuration...
(
    echo [options]
    echo addons_path = "%ODOO_DIR%\addons","%ODOO_DIR%\odoo\addons"
    echo db_host = %PGHOST%
    echo db_port = %PGPORT%
    echo db_user = %ODOO_DB_USER%
    echo db_password = %ODOO_DB_PASS%
    echo db_name = %ODOO_DB_NAME%
    echo http_port = 8069
    echo data_dir = %ODOO_DATA_DIR%
    echo log_level = info
) > "%ODOO_CONF%"
if errorlevel 1 (
    echo [ERROR] Failed to write odoo.conf.
    exit /b 1
)
exit /b 0

:resolve_pg_service
echo [6/8] Resolving PostgreSQL startup mode...
if exist "%PG_DATA%\PG_VERSION" (
    echo         Using project pgdata: %PG_DATA%
    exit /b 0
)
if defined PG_SERVICE exit /b 0
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "(Get-Service ^| Where-Object { $_.Name -like 'postgres*' -or $_.DisplayName -like 'PostgreSQL*' } ^| Select-Object -First 1 -ExpandProperty Name)"`) do set "PG_SERVICE=%%I"
if defined PG_SERVICE (
    echo         Falling back to Windows service: !PG_SERVICE!
    exit /b 0
)
echo [WARN] No project pgdata or PostgreSQL Windows service was found.
echo        Automatic startup will be skipped.
exit /b 0

:ensure_postgres
echo [7/8] Starting PostgreSQL and preparing database...
if not exist "%PG_BIN%\pg_isready.exe" (
    echo [WARN] PostgreSQL client tools not found at "%PG_BIN%".
    exit /b 0
)
if exist "%PG_DATA%\PG_VERSION" (
    "%PG_BIN%\pg_ctl.exe" -D "%PG_DATA%" -l "%PG_DATA%\startup.log" start >nul 2>&1
) else if defined PG_SERVICE (
    powershell -NoProfile -Command "$svc = Get-Service -Name '%PG_SERVICE%' -ErrorAction SilentlyContinue; if ($svc -and $svc.Status -ne 'Running') { Start-Service -Name '%PG_SERVICE%'; $svc.WaitForStatus('Running','00:00:30') }"
    if errorlevel 1 (
        echo [WARN] Failed to start PostgreSQL service %PG_SERVICE%.
        echo        Try running setup_en.bat as Administrator once.
        exit /b 0
    )
)
set "PG_READY="
for /l %%N in (1,1,30) do (
    "%PG_BIN%\pg_isready.exe" -h %PGHOST% -p %PGPORT% >nul 2>&1
    if not errorlevel 1 set "PG_READY=1"
    if defined PG_READY goto :postgres_ready
    timeout /t 1 /nobreak >nul
)
:postgres_ready
if not defined PG_READY (
    echo [WARN] PostgreSQL is not listening on %PGHOST%:%PGPORT%.
    echo        Start PostgreSQL manually, then rerun this script.
    exit /b 0
)

set "PGPASSWORD=%PGSUPERPASS%"
"%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -tAc "ALTER USER %PGSUPERUSER% WITH PASSWORD '%PGSUPERPASS%';" >nul 2>&1
"%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='%ODOO_DB_USER%';" | findstr /r /c:"^1$" >nul
if errorlevel 1 (
    "%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -c "CREATE USER %ODOO_DB_USER% WITH SUPERUSER PASSWORD '%ODOO_DB_PASS%';"
    if errorlevel 1 (
        echo [WARN] Failed to create PostgreSQL user %ODOO_DB_USER%.
        set "PGPASSWORD="
        exit /b 0
    )
) else (
    "%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -c "ALTER USER %ODOO_DB_USER% WITH SUPERUSER PASSWORD '%ODOO_DB_PASS%';" >nul 2>&1
)
"%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='%ODOO_DB_NAME%';" | findstr /r /c:"^1$" >nul
if errorlevel 1 (
    "%PG_BIN%\psql.exe" -U %PGSUPERUSER% -h %PGHOST% -p %PGPORT% -d postgres -c "CREATE DATABASE %ODOO_DB_NAME% OWNER %ODOO_DB_USER%;"
    if errorlevel 1 (
        echo [WARN] Failed to create database %ODOO_DB_NAME%.
        set "PGPASSWORD="
        exit /b 0
    )
)
set "PGPASSWORD="
exit /b 0

:start_odoo
echo [8/8] Starting Odoo web server...
powershell -NoProfile -Command "try { Get-NetTCPConnection -LocalPort 8069 -State Listen -ErrorAction Stop | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 (
    echo         Odoo is already listening on port 8069.
    exit /b 0
)
start "Odoo 19" cmd /k ""%PYTHON_EXE%" "%ODOO_DIR%\odoo-bin" -c "%ODOO_CONF%" --dev=xml,assets,reload,qweb"
timeout /t 5 /nobreak >nul
exit /b 0

:main
set "ODOO_DIR=%~dp0"
if "%ODOO_DIR:~-1%"=="\" set "ODOO_DIR=%ODOO_DIR:~0,-1%"
set "VENV_DIR=%ODOO_DIR%\.venv"
set "PYTHON_EXE=%VENV_DIR%\Scripts\python.exe"
set "PG_BIN=C:\Program Files\PostgreSQL\17\bin"
set "PGHOST=localhost"
set "PGPORT=5432"
set "PGSUPERUSER=postgres"
set "PGSUPERPASS=admin"
set "ODOO_DB_USER=odoo"
set "ODOO_DB_PASS=admin"
set "ODOO_DB_NAME=odoo"
set "ODOO_CONF=%ODOO_DIR%\odoo.conf"
set "ODOO_DATA_DIR=%ODOO_DIR%\.odoo_runtime"
set "REQ_FILE=%ODOO_DIR%\requirements.txt"
set "PG_DATA=%ODOO_DIR%\pgdata"
set "PG_SERVICE="
set "UV_CACHE_DIR=%ODOO_DIR%\.uv-cache"

echo ================================================
echo  Odoo Full Setup And Start
echo ================================================
echo  Project: %ODOO_DIR%
echo.

call :require_file "%REQ_FILE%" "requirements.txt"
if errorlevel 1 exit /b 1
call :resolve_uv
if errorlevel 1 exit /b 1
call :ensure_venv
if errorlevel 1 exit /b 1
call :ensure_packaging
if errorlevel 1 exit /b 1
call :install_python_deps
if errorlevel 1 exit /b 1
call :write_odoo_conf
if errorlevel 1 exit /b 1
call :resolve_pg_service
if errorlevel 1 exit /b 1
call :ensure_postgres
if errorlevel 1 exit /b 1
call :start_odoo
if errorlevel 1 exit /b 1

echo.
echo ================================================
echo  Setup complete
echo ================================================
echo  Frontend: http://localhost:8069
echo  Backend:  Odoo server started with "%ODOO_CONF%"
echo.
exit /b 0
