const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'solvex-imob-flow-main', 'src');
const pathsToRefactor = [
  path.join(baseDir, 'pages', 'AdGeneratorPage.tsx'),
  path.join(baseDir, 'pages', 'AdminPage.tsx'),
  path.join(baseDir, 'pages', 'AdsPage.tsx'),
  path.join(baseDir, 'pages', 'ForecastPage.tsx'),
  path.join(baseDir, 'pages', 'GlobalPerformancePage.tsx'),
  path.join(baseDir, 'pages', 'IECIPage.tsx'),
  path.join(baseDir, 'pages', 'IntegrationsPage.tsx'),
  path.join(baseDir, 'pages', 'PropertiesPage.tsx'),
];

for (const fp of pathsToRefactor) {
  if (!fs.existsSync(fp)) continue;
  let code = fs.readFileSync(fp, 'utf8');
  
  if (fp.includes('AdGeneratorPage')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<unknown>');
  else if (fp.includes('AdminPage')) code = code.replace(/<any\[\]>/g, '<Company[]>').replace(/<any>/g, '<Company | null>');
  else if (fp.includes('AdsPage')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<{ads?: any[], data?: any[]}>');
  else if (fp.includes('ForecastPage')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<unknown>');
  else if (fp.includes('GlobalPerformance')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<{data?: any[]}>');
  else if (fp.includes('IECIPage')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<unknown>');
  else if (fp.includes('IntegrationsPage')) code = code.replace(/<any\[\]>/g, '<any[]>').replace(/<any>/g, '<unknown>');
  else if (fp.includes('PropertiesPage')) code = code.replace(/<any\[\]>/g, '<Property[]>').replace(/<any>/g, '<{properties?: Property[], data?: Property[]}>');

  // Add import if needed
  if ((fp.includes('AdminPage') || fp.includes('PropertiesPage')) && !code.includes('import { ')) {
    code = code.replace(/import \{.*?lucide-react.*?;/, match => match + \"\\nimport { Company, Property } from '@/types/shared';\");
  }

  fs.writeFileSync(fp, code);
}
console.log('Script done');
