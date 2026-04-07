const fs = require('fs');
const path = require('path');
const n8nDir = path.join(__dirname, 'n8n');
const files = fs.readdirSync(n8nDir).filter(f => f.endsWith('.json'));

files.forEach(file => {
  const filePath = path.join(n8nDir, file);
  let rawContent = fs.readFileSync(filePath, 'utf8');

  // Fix unescaped quotes inside jsonBody from previous patch
  rawContent = rawContent.replace(
    /\"jsonBody\": \"\{ \"email\"/,
    '\"jsonBody\": \"{ \\\"email\\\"'
  );
  rawContent = rawContent.replace(
    /\"email\": \"admin@solvex\.com\", \"password\": \"admin123\" \}\"/g,
    '\\\"email\\\": \\\"admin@solvex.com\\\", \\\"password\\\": \\\"admin123\\\" }\"'
  );

  fs.writeFileSync(filePath, rawContent);
  console.log('Fixed ' + file);
});
