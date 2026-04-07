const fs = require('fs');

const path = require('path');

const dir = path.join(__dirname, 'n8n');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    let modified = false;

    // Fix webhook node name / references (if needed, but keeping name 'Webhook — MegaAPI' -> 'Webhook — Evolution' is risky for connections unless we do a RegExp)
    if (content.includes('MegaAPI')) {
        // Replace node type httpRequest URL and Headers
        content = content.replace(/'https:\/\/api\.megaapi\.com\.br' }?\/rest\/sendMessage\/text/g, "http://3.12.166.63:8080' }/message/sendText/solvex_instance");
        
        // This regex aims at replacing the MegaAPI Authorization header logic
        content = content.replace(/\{ "name": "Authorization", "value": "=Bearer \{\{ \$vars\.MEGAAPI_TOKEN \}\}" \}/g, '{ "name": "apikey", "value": "solvex_master_secret_2026" }');

        // We also need to fix the Body Payload which is slightly different in Evolution ({ number, textMessage: { text: ... } } instead of { phone, message: ... })
        // Let's replace the stringify
        content = content.replace(/phone: \$vars\.SOLVEX_REPORT_PHONE, message: \$json\.relatorio/g, "number: $vars.SOLVEX_REPORT_PHONE, textMessage: { text: $json.relatorio }");
        
        // For Alice:
        content = content.replace(/phone: \$\('Mensagens Consolidadas'\)\.item\.json\.chat_id, message: \$json\.mensagens \|\| \$json/g, "number: $('Mensagens Consolidadas').item.json.chat_id, textMessage: { text: $json.mensagens || $json }");
        
        // For Alice follow up:
        content = content.replace(/phone: \$json\.phone, message: \$json\.fuMessage/g, "number: $json.phone, textMessage: { text: $json.fuMessage }");

        // General occurrences of MegaAPI -> Evolution API
        content = content.replace(/MegaAPI —/g, "Evolution API —");
        // Update names in connections
        // Note: the node names in Alice might have been changed, but connections use string exact match. 
        // string.replace(/MegaAPI —/g, "Evolution API —") does it globally so connections are updated too!
        
        fs.writeFileSync(filePath, content);
        console.log(`Updated file: ${file} to use Evolution API`);
    }
});
