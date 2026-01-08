@echo off
echo Iniciando aplicacao...
echo.

cd /d "C:\Users\AJ Home Builders\Documents\Up2Date"

echo Verificando dependencias...
if not exist "node_modules" (
    echo Instalando dependencias do servidor...
    call npm install
)

if not exist "client\node_modules" (
    echo Instalando dependencias do cliente...
    cd client
    call npm install
    cd ..
)

echo.
echo Iniciando servidor e cliente...
echo A aplicacao estara disponivel em http://localhost:3000
echo.
echo Pressione Ctrl+C para parar a aplicacao
echo.

call npm run dev

pause






