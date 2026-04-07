const fs = require('fs');
const path = require('path');

const n8nDir = path.join(__dirname, 'n8n');
if (!fs.existsSync(n8nDir)) {
  console.log('Pasta n8n não encontrada!');
  process.exit(1);
}

const files = fs.readdirSync(n8nDir).filter(f => f.endsWith('.json'));

files.forEach(file => {
  const filePath = path.join(n8nDir, file);
  try {
    let rawContent = fs.readFileSync(filePath, 'utf8');

    // 1. Desativar a validação do Código que barrava o fluxo por falta de variáveis
    rawContent = rawContent.replace(
      /const required = \['SOLVEX_API_URL', 'SOLVEX_API_EMAIL', 'SOLVEX_API_PASSWORD'\];[\s\S]*?return \[\{ json: \{ validated: true \} \}\];/g,
      "return [{ json: { validated: true, note: 'Validacao ignorada pelo script de auto-fix' } }];"
    );

    // 2. Substituir a URL Global pela URL do seu servidor AWS
    rawContent = rawContent.replace(/=\{\{ \$vars\.SOLVEX_API_URL \}\}/g, 'http://3.12.166.63');
    rawContent = rawContent.replace(/\{\{ \$vars\.SOLVEX_API_URL \}\}/g, 'http://3.12.166.63');

    // 3. Substituir Email e Senha (auth login) dinamico por hardcode
    rawContent = rawContent.replace(
      /=\{\{ JSON\.stringify\(\{ email: \$vars\.SOLVEX_API_EMAIL, password: \$vars\.SOLVEX_API_PASSWORD \}\) \}\}/g,
      '{ "email": "admin@solvex.com", "password": "admin123" }'
    );

    // Salvar arquivo editado
    fs.writeFileSync(filePath, rawContent);
    console.log(`✅ Atualizado com sucesso: ${file}`);
  } catch (error) {
    console.error(`Erro ao processar ${file}:`, error);
  }
});
