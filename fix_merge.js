const fs = require('fs');
const file = 'n8n/05-sub-workflow-ads.json';
let data = JSON.parse(fs.readFileSync(file, 'utf8'));

// Delete the Merge node
data.nodes = data.nodes.filter(n => !n.name.includes('Combinar Resultados'));

// Rewrite connections manually
data.connections['Auth — Login SOLVEX'] = { main: [[{ node: 'HTTP — GET Ads Generated', type: 'main', index: 0 }]] };
data.connections['HTTP — GET Ads Generated'] = { main: [[{ node: 'HTTP — GET Ads Concorrentes', type: 'main', index: 0 }]] };
data.connections['HTTP — GET Ads Concorrentes'] = { main: [[{ node: 'Code — Calcular Métricas', type: 'main', index: 0 }]] };

// Clean up old merge references
if (data.connections['Merge — Combinar Resultados']) {
    delete data.connections['Merge — Combinar Resultados'];
}

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Fixed pipeline logic in workflow 05');
