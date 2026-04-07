#!/bin/bash
# ============================================
# SOLVEX IMOB - Deploy Rápido (apenas código)
# Para quando o setup já foi feito
# ============================================

set -e

EC2_IP="3.12.166.63"
EC2_USER="ubuntu"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Encontrar chave
if [ -f "$SCRIPT_DIR/api.pem" ]; then
    KEY_PATH="$SCRIPT_DIR/api.pem"
elif [ -f "$HOME/.ssh/api.pem" ]; then
    KEY_PATH="$HOME/.ssh/api.pem"
else
    echo "ERRO: api.pem não encontrada!"
    exit 1
fi

SSH_CMD="ssh -i $KEY_PATH -o StrictHostKeyChecking=no $EC2_USER@$EC2_IP"
SCP_CMD="scp -i $KEY_PATH -o StrictHostKeyChecking=no"

echo "Deploy rápido para $EC2_IP..."

# Build backend
cd "$PROJECT_DIR"
npx prisma generate
npm run build

# Build frontend
cd solvex-imob-flow-main
npm run build

# Enviar backend
cd "$PROJECT_DIR"
tar --exclude='node_modules' --exclude='.next/cache' --exclude='solvex-imob-flow-main' --exclude='.git' --exclude='infra' -czf /tmp/solvex-api.tar.gz .
$SCP_CMD /tmp/solvex-api.tar.gz $EC2_USER@$EC2_IP:/tmp/

# Enviar frontend
cd "$PROJECT_DIR/solvex-imob-flow-main"
tar -czf /tmp/solvex-frontend.tar.gz dist/
$SCP_CMD /tmp/solvex-frontend.tar.gz $EC2_USER@$EC2_IP:/tmp/

# Deploy remoto
$SSH_CMD << 'EOF'
set -e

# Backend
cd /home/ubuntu/solvex-api
rm -rf .next app lib prisma public package.json package-lock.json next.config.ts tsconfig.json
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

# Restart
pm2 restart all
pm2 save

echo "Deploy concluído!"
EOF

rm -f /tmp/solvex-api.tar.gz /tmp/solvex-frontend.tar.gz

echo ""
echo "Deploy finalizado! Verifique:"
echo "  http://$EC2_IP/api/health"
