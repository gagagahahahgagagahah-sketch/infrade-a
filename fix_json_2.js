const fs = require('fs');
const path = require('path');
const n8nDir = path.join(__dirname, 'n8n');
const files = fs.readdirSync(n8nDir).filter(f => f.endsWith('.json'));

files.forEach(file => {
  const filePath = path.join(n8nDir, file);
  let rawContent = fs.readFileSync(filePath, 'utf8');

  // Hard replace the exact broken string that currently exists in the files:
  rawContent = rawContent.replace(
    /\"jsonBody\": \"\{ \\\"email\\\": \"admin@solvex\.com\", \"password\": \"admin123\" \}\"/g,
    '\"jsonBody\": \"{ \\\"email\\\": \\\"admin@solvex.com\\\", \\\"password\\\": \\\"admin123\\\" }\"'
  );
  
  rawContent = rawContent.replace(
    /\"jsonBody\": \"\{ \"email\": \"admin@solvex\.com\", \"password\": \"admin123\" \}\"/g,
    '\"jsonBody\": \"{ \\\"email\\\": \\\"admin@solvex.com\\\", \\\"password\\\": \\\"admin123\\\" }\"'
  );

  fs.writeFileSync(filePath, rawContent);
  console.log('Final fix applied to ' + file);
});
