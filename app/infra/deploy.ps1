# ============================================
# SOLVEX IMOB - Deploy via PowerShell (Windows)
# Servidor: 3.12.166.63
# ============================================

param(
    [switch]$Setup,        # Primeira vez: instala tudo na EC2
    [switch]$Deploy,       # Deploy normal (código)
    [switch]$Quick,        # Deploy rápido (sem build local)
    [switch]$Status,       # Ver status dos serviços
    [switch]$Logs,         # Ver logs
    [switch]$Restart       # Reiniciar serviços
)

$EC2_IP = "3.12.166.63"
$EC2_USER = "ubuntu"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

# Procurar a chave
$KeyPaths = @(
    "$ScriptDir\api.pem",
    "$env:USERPROFILE\.ssh\api.pem",
    "$ProjectDir\api.pem"
)

$KeyPath = $null
foreach ($p in $KeyPaths) {
    if (Test-Path $p) {
        $KeyPath = $p
        break
    }
}

if (-not $KeyPath) {
    Write-Host "ERRO: api.pem não encontrada!" -ForegroundColor Red
    Write-Host "Coloque a chave em: $ScriptDir\api.pem"
    Write-Host "Ou em: $env:USERPROFILE\.ssh\api.pem"
    exit 1
}

function Invoke-SSH {
    param([string]$Command)
    & ssh -i $KeyPath -o StrictHostKeyChecking=no "$EC2_USER@$EC2_IP" $Command
}

function Invoke-SCP {
    param([string]$Source, [string]$Dest)
    & scp -i $KeyPath -o StrictHostKeyChecking=no $Source "$EC2_USER@$EC2_IP`:$Dest"
}

# ============================================
# SETUP - Primeira vez
# ============================================
if ($Setup) {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "  SOLVEX IMOB - Setup Inicial da EC2" -ForegroundColor Cyan
    Write-Host "  Servidor: $EC2_IP" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Cyan

    Write-Host "`n[1/4] Atualizando sistema e instalando Node.js..." -ForegroundColor Yellow
    Invoke-SSH @'
set -e
echo "Ubuntu: $(lsb_release -ds)"
sudo apt-get update -qq && sudo apt-get upgrade -y -qq
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y -qq nodejs git nginx
echo "Node: $(node -v)"
echo "npm: $(npm -v)"
'@

    Write-Host "`n[2/4] Instalando PM2 e dependências globais..." -ForegroundColor Yellow
    Invoke-SSH @'
sudo npm install -g pm2 serve
pm2 startup systemd -u ubuntu --hp /home/ubuntu
'@

    Write-Host "`n[3/4] Configurando firewall..." -ForegroundColor Yellow
    Invoke-SSH @'
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
'@

    Write-Host "`n[4/4] Criando estrutura de pastas..." -ForegroundColor Yellow
    Invoke-SSH @'
mkdir -p /home/ubuntu/solvex-api
mkdir -p /home/ubuntu/solvex-frontend
mkdir -p /home/ubuntu/logs
'@

    Write-Host "`n[5/5] Enviando .env.production..." -ForegroundColor Yellow
    Invoke-SCP "$ScriptDir\.env.production" "/home/ubuntu/solvex-api/.env"

    Write-Host "`nSetup concluído!" -ForegroundColor Green
    Write-Host "Agora rode: .\deploy.ps1 -Deploy" -ForegroundColor Yellow
    exit 0
}

# ============================================
# DEPLOY - Código completo
# ============================================
if ($Deploy) {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "  SOLVEX IMOB - Deploy Completo" -ForegroundColor Cyan
    Write-Host "  Servidor: $EC2_IP" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Cyan

    Write-Host "`n[1/5] Build do backend..." -ForegroundColor Yellow
    Set-Location $ProjectDir
    & npm install 2>$null
    & npx prisma generate
    & npm run build
    if ($LASTEXITCODE -ne 0) { Write-Host "ERRO no build do backend!" -ForegroundColor Red; exit 1 }

    Write-Host "`n[2/5] Build do frontend..." -ForegroundColor Yellow
    Set-Location "$ProjectDir\solvex-imob-flow-main"
    & npm install 2>$null
    & npm run build
    if ($LASTEXITCODE -ne 0) { Write-Host "ERRO no build do frontend!" -ForegroundColor Red; exit 1 }

    Write-Host "`n[3/5] Enviando backend..." -ForegroundColor Yellow
    Set-Location $ProjectDir
    tar --exclude='node_modules' --exclude='.next' --exclude='solvex-imob-flow-main' --exclude='.git' --exclude='infra' --exclude='n8n arquivos' -czf "$env:TEMP\solvex-api.tar.gz" .
    Invoke-SCP "$env:TEMP\solvex-api.tar.gz" "/tmp/"

    Write-Host "`n[4/5] Enviando frontend..." -ForegroundColor Yellow
    Set-Location "$ProjectDir\solvex-imob-flow-main"
    tar -czf "$env:TEMP\solvex-frontend.tar.gz" "dist"
    Invoke-SCP "$env:TEMP\solvex-frontend.tar.gz" "/tmp/"

    Write-Host "`n[5/5] Instalando e iniciando no servidor..." -ForegroundColor Yellow
    Invoke-SSH @'
set -e

# Backend
cd /home/ubuntu/solvex-api
rm -rf .next app lib prisma public package.json package-lock.json next.config.ts tsconfig.json tsconfig.tsbuildinfo next-env.d.ts postcss.config.mjs
tar -xzf /tmp/solvex-api.tar.gz -C /home/ubuntu/solvex-api
rm /tmp/solvex-api.tar.gz
npm install --production
npx prisma generate
npx prisma db push

# Frontend
cd /home/ubuntu/solvex-frontend
rm -rf dist
tar -xzf /tmp/solvex-frontend.tar.gz -C /home/ubuntu/solvex-frontend
rm /tmp/solvex-frontend.tar.gz

# Nginx
sudo bash -c 'cat > /etc/nginx/sites-available/solvex << "NGINX"
server {
    listen 80;
    server_name _;
    gzip on;
    gzip_types text/plain text/css application/json application/javascript;
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 90s;
    }
    location / {
        proxy_pass http://127.0.0.1:5173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    client_max_body_size 10M;
}
NGINX'
sudo ln -sf /etc/nginx/sites-available/solvex /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx

# PM2
pm2 delete all 2>/dev/null || true
pm2 start /home/ubuntu/ecosystem.config.js --env production 2>/dev/null || \
pm2 start node_modules/.bin/next --name solvex-api -- start --cwd /home/ubuntu/solvex-api
pm2 start "npx serve -s dist -l 5173" --name solvex-frontend --cwd /home/ubuntu/solvex-frontend
pm2 save

echo ""
echo "=== STATUS ==="
pm2 status
'@

    Remove-Item "$env:TEMP\solvex-api.tar.gz" -ErrorAction SilentlyContinue
    Remove-Item "$env:TEMP\solvex-frontend.tar.gz" -ErrorAction SilentlyContinue

    Write-Host "`n==========================================" -ForegroundColor Green
    Write-Host "  Deploy concluído!" -ForegroundColor Green
    Write-Host "  Frontend: http://$EC2_IP" -ForegroundColor Green
    Write-Host "  API:      http://$EC2_IP/api/health" -ForegroundColor Green
    Write-Host "==========================================" -ForegroundColor Green
    exit 0
}

# ============================================
# QUICK DEPLOY - Apenas código, sem build local
# ============================================
if ($Quick) {
    Write-Host "Deploy rápido para $EC2_IP..." -ForegroundColor Cyan

    Write-Host "Enviando arquivos..." -ForegroundColor Yellow
    Set-Location $ProjectDir

    # Envia tudo e faz build no servidor
    tar --exclude='node_modules' --exclude='.next' --exclude='solvex-imob-flow-main\node_modules' --exclude='solvex-imob-flow-main\dist' --exclude='.git' --exclude='infra' --exclude='n8n arquivos' -czf "$env:TEMP\solvex-full.tar.gz" .
    Invoke-SCP "$env:TEMP\solvex-full.tar.gz" "/tmp/"

    Invoke-SSH @'
set -e
cd /home/ubuntu/solvex-api
tar -xzf /tmp/solvex-full.tar.gz -C /home/ubuntu/solvex-api
rm /tmp/solvex-full.tar.gz

npm install
npx prisma generate
npm run build

cd /home/ubuntu/solvex-frontend
rm -rf src dist index.html package.json vite.config.ts tailwind.config.ts
cp -r /home/ubuntu/solvex-api/solvex-imob-flow-main/* .
npm install
npm run build

npx prisma db push
pm2 restart all
pm2 save
echo "Deploy concluído!"
'@

    Remove-Item "$env:TEMP\solvex-full.tar.gz" -ErrorAction SilentlyContinue
    Write-Host "OK! http://$EC2_IP/api/health" -ForegroundColor Green
    exit 0
}

# ============================================
# STATUS
# ============================================
if ($Status) {
    Write-Host "`nStatus dos serviços:" -ForegroundColor Cyan
    Invoke-SSH "pm2 status && echo '' && sudo systemctl status nginx --no-pager -l"
    exit 0
}

# ============================================
# LOGS
# ============================================
if ($Logs) {
    Write-Host "`nLogs (Ctrl+C para sair):" -ForegroundColor Cyan
    Invoke-SSH "pm2 logs solvex-api --lines 50"
    exit 0
}

# ============================================
# RESTART
# ============================================
if ($Restart) {
    Write-Host "Reiniciando serviços..." -ForegroundColor Yellow
    Invoke-SSH "pm2 restart all && sudo systemctl restart nginx"
    Write-Host "OK!" -ForegroundColor Green
    exit 0
}

# ============================================
# Menu de ajuda
# ============================================
Write-Host @"
==========================================
  SOLVEX IMOB - Deploy Script
==========================================

Uso:
  .\deploy.ps1 -Setup      Primeira vez (instala tudo na EC2)
  .\deploy.ps1 -Deploy     Deploy completo (build local + upload)
  .\deploy.ps1 -Quick      Deploy rápido (build no servidor)
  .\deploy.ps1 -Status     Ver status PM2 + Nginx
  .\deploy.ps1 -Logs       Ver logs do backend
  .\deploy.ps1 -Restart    Reiniciar tudo

Servidor: $EC2_IP
Chave: $KeyPath

==========================================
"@ -ForegroundColor Cyan
