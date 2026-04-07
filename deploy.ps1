Write-Host "Compressing..."
tar.exe --exclude="node_modules" --exclude=".next" --exclude=".git" --exclude="solvex-imob-flow-main/node_modules" --exclude="solvex-imob-flow-main/dist" -czf deploy.tar.gz .
Write-Host "Creating remote folder..."
ssh -o StrictHostKeyChecking=no -i "C:\Users\dn1\.ssh\api.pem" ubuntu@3.12.166.63 "sudo mkdir -p /var/www/solvex-imob && sudo chown -R ubuntu:ubuntu /var/www/solvex-imob"
Write-Host "Uploading..."
scp -o StrictHostKeyChecking=no -i "C:\Users\dn1\.ssh\api.pem" deploy.tar.gz ubuntu@3.12.166.63:/var/www/solvex-imob/
Write-Host "Extracting and building..."
ssh -o StrictHostKeyChecking=no -i "C:\Users\dn1\.ssh\api.pem" ubuntu@3.12.166.63 "cd /var/www/solvex-imob && tar -xzf deploy.tar.gz && npm install && npx prisma db push && npm run build && pm2 delete solvex-api || true && pm2 start npm --name 'solvex-api' -- start"
Write-Host "Done"
