# Script para iniciar a aplicação
Write-Host "Iniciando aplicacao..." -ForegroundColor Green
Write-Host ""

# Navegar para o diretório
Set-Location "C:\Users\AJ Home Builders\Documents\Up2Date"

# Verificar se node_modules existe
if (-not (Test-Path "node_modules")) {
    Write-Host "Instalando dependencias do servidor..." -ForegroundColor Yellow
    npm install
}

if (-not (Test-Path "client\node_modules")) {
    Write-Host "Instalando dependencias do cliente..." -ForegroundColor Yellow
    Set-Location "client"
    npm install
    Set-Location ".."
}

Write-Host ""
Write-Host "Iniciando servidor e cliente..." -ForegroundColor Green
Write-Host "Aguarde alguns segundos..." -ForegroundColor Yellow
Write-Host ""

# Iniciar aplicação
npm run dev

