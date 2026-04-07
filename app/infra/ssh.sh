#!/bin/bash
# ============================================
# SOLVEX IMOB - SSH Helper
# Conecta na EC2 rapidamente
# ============================================

EC2_IP="3.12.166.63"
EC2_USER="ubuntu"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "$SCRIPT_DIR/api.pem" ]; then
    KEY_PATH="$SCRIPT_DIR/api.pem"
elif [ -f "$HOME/.ssh/api.pem" ]; then
    KEY_PATH="$HOME/.ssh/api.pem"
else
    echo "ERRO: api.pem não encontrada!"
    echo "Coloque em: $SCRIPT_DIR/api.pem"
    exit 1
fi

chmod 400 "$KEY_PATH"
ssh -i "$KEY_PATH" -o StrictHostKeyChecking=no $EC2_USER@$EC2_IP
