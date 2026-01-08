@echo off
chcp 65001 >nul
title Iniciando Aplicacao Up2Date
color 0A

echo ========================================
echo   INICIANDO APLICACAO UP2DATE
echo ========================================
echo.

cd /d "%~dp0"

echo [1/4] Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo    ERRO: Node.js nao encontrado!
    echo    Por favor, instale Node.js de https://nodejs.org
    pause
    exit /b 1
)
echo    OK: Node.js instalado
node --version

echo.
echo [2/4] Verificando dependencias...
if not exist "node_modules" (
    echo    Instalando dependencias do servidor...
    call npm install
    if errorlevel 1 (
        echo    ERRO ao instalar dependencias do servidor
        pause
        exit /b 1
    )
)

if not exist "client\node_modules" (
    echo    Instalando dependencias do cliente...
    cd client
    call npm install
    if errorlevel 1 (
        echo    ERRO ao instalar dependencias do cliente
        pause
        exit /b 1
    )
    cd ..
)

echo    OK: Dependencias instaladas

echo.
echo [3/4] Verificando configuracao...
if not exist "server\.env" (
    echo    AVISO: Arquivo server\.env nao encontrado
    echo    Criando arquivo .env basico...
    (
        echo PORT=5000
        echo # Adicione suas credenciais do Supabase aqui:
        echo # SUPABASE_URL=
        echo # SUPABASE_SERVICE_ROLE_KEY=
        echo # GEMINI_API_KEY=
    ) > "server\.env"
    echo    Arquivo server\.env criado. Por favor, configure as credenciais.
)

echo.
echo [4/4] Iniciando servidor e cliente...
echo.
echo ========================================
echo   A aplicacao estara disponivel em:
echo   http://localhost:3000
echo ========================================
echo.
echo Pressione Ctrl+C para parar a aplicacao
echo.

call npm run dev

if errorlevel 1 (
    echo.
    echo ========================================
    echo   ERRO ao iniciar aplicacao
    echo ========================================
    echo.
    echo Verifique os erros acima.
    pause
)






