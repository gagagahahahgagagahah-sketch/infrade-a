#!/bin/bash
# ============================================
# SOLVEX IMOB - Deploy Backend + Frontend
# Servidor: 3.12.166.63
# ============================================

set -e

EC2_IP="3.12.166.63"
EC2_USER="ubuntu"
KEY_FILE="api.pem"
API_DIR="/home/ubuntu/solvex-api"
FE_DIR="/home/ubuntu/solvex-frontend"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "=========================================="
echo "  SOLVEX IMOB - Deploy"
echo "  Servidor: $EC2_IP"
echo "=========================================="

# Verificar se a chave existe
if [ ! -f "$SCRIPT_DIR/$KEY_FILE" ] && [ ! -f "$HOME/.ssh/$KEY_FILE" ] && [ ! -f "$SCRIPT_DIR/../$KEY_FILE" ]; then
    echo "ERRO: Chave $KEY_FILE não encontrada!"
    echo "Coloque a chave em: $SCRIPT_DIR/$KEY_FILE"
    exit 1
fi

# Encontrar a chave
if [ -f "$SCRIPT_DIR/$KEY_FILE" ]; then
    KEY_PATH="$SCRIPT_DIR/$KEY_FILE"
elif [ -f "$HOME/.ssh/$KEY_FILE" ]; then
    KEY_PATH="$HOME/.ssh/$KEY_FILE"
else
    KEY_PATH="$SCRIPT_DIR/../$KEY_FILE"
fi

SSH_CMD="ssh -i $KEY_PATH -o StrictHostKeyChecking=no $EC2_USER@$EC2_IP"
SCP_CMD="scp -i $KEY_PATH -o StrictHostKeyChecking=no"

echo ""
echo "[1/6] Fazendo build do backend localmente..."
cd "$PROJECT_DIR"
npm install --production=false 2>/dev/null || true
npx prisma generate
npm run build

echo ""
echo "[2/6] Fazendo build do frontend localmente..."
cd "$PROJECT_DIR/solvex-imob-flow-main"
npm install 2>/dev/null || true
npm run build

echo ""
echo "[3/6] Enviando backend para EC2..."
cd "$PROJECT_DIR"

# Criar tarball do backend (excluindo node_modules, .next/cache, frontend)
tar --exclude='node_modules' \
    --exclude='.next/cache' \
    --exclude='solvex-imob-flow-main' \
    --exclude='.git' \
    --exclude='infra' \
    --exclude='n8n arquivos' \
    -czf /tmp/solvex-api.tar.gz .

$SCP_CMD /tmp/solvex-api.tar.gz $EC2_USER@$EC2_IP:/tmp/

$SSH_CMD << 'REMOTE_SCRIPT'
set -e
cd /home/ubuntu/solvex-api
rm -rf .next app lib prisma public package.json package-lock.json next.config.ts tsconfig.json tsconfig.tsbuildinfo next-env.d.ts postcss.config.mjs
tar -xzf /tmp/solvex-api.tar.gz -C /home/ubuntu/solvex-api
rm /tmp/solvex-api.tar.gz
npm install --production
npx prisma generate
cd /home/ubuntu
REMOTE_SCRIPT

echo ""
echo "[4/6] Enviando frontend para EC2..."
cd "$PROJECT_DIR/solvex-imob-flow-main"

# Criar tarball do frontend build
tar -czf /tmp/solvex-frontend.tar.gz dist/

$SCP_CMD /tmp/solvex-frontend.tar.gz $EC2_USER@$EC2_IP:/tmp/

$SSH_CMD << 'REMOTE_SCRIPT'
set -e
cd /home/ubuntu/solvex-frontend
rm -rf dist
tar -xzf /tmp/solvex-frontend.tar.gz -C /home/ubuntu/solvex-frontend
rm /tmp/solvex-frontend.tar.gz
REMOTE_SCRIPT

echo ""
echo "[5/6] Configurando Nginx..."
$SCP_CMD "$SCRIPT_DIR/nginx.conf" $EC2_USER@$EC2_IP:/tmp/solvex-nginx.conf

$SSH_CMD << 'REMOTE_SCRIPT'
sudo cp /tmp/solvex-nginx.conf /etc/nginx/sites-available/solvex
sudo ln -sf /etc/nginx/sites-available/solvex /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx
rm /tmp/solvex-nginx.conf
REMOTE_SCRIPT

echo ""
echo "[6/6] Iniciando aplicações com PM2..."
$SCP_CMD "$SCRIPT_DIR/ecosystem.config.js" $EC2_USER@$EC2_IP:/tmp/

$SSH_CMD << 'REMOTE_SCRIPT'
# Copiar .env se não existir
if [ ! -f /home/ubuntu/solvex-api/.env ]; then
    echo "AVISO: .env não existe no servidor. Copie manualmente!"
fi

# Sincronizar schema com banco
cd /home/ubuntu/solvex-api
npx prisma db push

# Iniciar com PM2
cp /tmp/ecosystem.config.js /home/ubuntu/ecosystem.config.js
cd /home/ubuntu
pm2 delete all 2>/dev/null || true
pm2 start ecosystem.config.js --env production
pm2 save

rm /tmp/ecosystem.config.js
REMOTE_SCRIPT

rm -f /tmp/solvex-api.tar.gz /tmp/solvex-frontend.tar.gz

echo ""
echo "=========================================="
echo "  Deploy concluído!"
echo "=========================================="
echo "  Frontend: http://$EC2_IP"
echo "  API:      http://$EC2_IP/api/health"
echo "  PM2:      ssh -i $KEY_PATH $EC2_USER@$EC2_IP 'pm2 status'"
echo "=========================================="
