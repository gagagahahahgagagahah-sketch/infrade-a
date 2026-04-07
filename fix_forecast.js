const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'n8n/04-sub-workflow-forecast.json');

let content = fs.readFileSync(file, 'utf8');

// Change "type": "object" to "type": "array" for the breakdown field assignment
content = content.replace(
  /\"name\": \"breakdown\", \"type\": \"object\", \"value\": \"=\{\{ \$json\.breakdown \|\| \[\] \}\}\"/g,
  '"name": "breakdown", "type": "array", "value": "={{ $json.breakdown || [] }}"'
);

fs.writeFileSync(file, content);
console.log('Fixed array type error in Forecast JSON');
