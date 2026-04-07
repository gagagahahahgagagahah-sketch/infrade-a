#!/bin/bash
# ============================================
# SOLVEX IMOB - Setup inicial da EC2
# Ubuntu 24.04 LTS
# ============================================

set -e

echo "=========================================="
echo "  SOLVEX IMOB - Setup da EC2"
echo "=========================================="

# 1. Atualizar sistema
echo "[1/7] Atualizando sistema..."
apt-get update && apt-get upgrade -y

# 2. Instalar Node.js 20 LTS
echo "[2/7] Instalando Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 3. Instalar dependências do sistema
echo "[3/7] Instalando dependências..."
apt-get install -y git nginx certbot python3-certbot-nginx ufw

# 4. Instalar PM2 globalmente
echo "[4/7] Instalando PM2..."
npm install -g pm2
pm2 startup systemd -u ubuntu --hp /home/ubuntu

# 5. Instalar serve para o frontend
echo "[5/7] Instalando serve..."
npm install -g serve

# 6. Configurar firewall
echo "[6/7] Configurando firewall..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 7. Criar estrutura de pastas
echo "[7/7] Criando estrutura de pastas..."
mkdir -p /home/ubuntu/solvex-api
mkdir -p /home/ubuntu/solvex-frontend
mkdir -p /home/ubuntu/logs
mkdir -p /home/ubuntu/backups

chown -R ubuntu:ubuntu /home/ubuntu/solvex-api
chown -R ubuntu:ubuntu /home/ubuntu/solvex-frontend
chown -R ubuntu:ubuntu /home/ubuntu/logs
chown -R ubuntu:ubuntu /home/ubuntu/backups

echo ""
echo "=========================================="
echo "  Setup concluído!"
echo "=========================================="
echo "Node: $(node -v)"
echo "npm: $(npm -v)"
echo "PM2: $(pm2 -v)"
echo ""
echo "Próximos passos:"
echo "1. Copiar o .env.production para /home/ubuntu/solvex-api/.env"
echo "2. Clonar o repositório"
echo "3. Rodar o deploy"
echo "=========================================="
