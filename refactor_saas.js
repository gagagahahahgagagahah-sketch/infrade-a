const fs = require('fs');
const path = require('path');

const filesToRefactor = [
  'app/api/dashboard/route.ts',
  'app/api/ieci/route.ts',
  'app/api/pipeline/route.ts',
  'app/api/forecast/vgv/route.ts'
];

const injection = `
    let targetCompanyId = auth.companyId
    if (auth.user.role === 'SERVICE' || auth.user.role === 'N8N_SERVICE' || auth.user.role === 'SUPER_ADMIN') {
      const queryCompany = req.nextUrl.searchParams.get('companyId')
      if (queryCompany) targetCompanyId = queryCompany
    }
`;

for (const relPath of filesToRefactor) {
  const fullPath = path.join(__dirname, relPath);
  if (!fs.existsSync(fullPath)) continue;

  let content = fs.readFileSync(fullPath, 'utf8');

  // Insert targetCompanyId extraction logic
  if (!content.includes('targetCompanyId')) {
    content = content.replace(
      'if (auth instanceof NextResponse) return auth',
      'if (auth instanceof NextResponse) return auth\n' + injection
    );
  }

  // Replace auth.companyId -> targetCompanyId globally, 
  // BUT don't replace if it's already targetCompanyId
  content = content.replace(/auth\.companyId/g, 'targetCompanyId');

  // We actually replaced the assignment `targetCompanyId = auth.companyId`, so let's fix it:
  content = content.replace(/let targetCompanyId = targetCompanyId/g, 'let targetCompanyId = auth.companyId');

  fs.writeFileSync(fullPath, content);
  console.log(`Refatored: ${relPath}`);
}

// 2. Create the Admin/N8N endpoint to list all companies
const companiesDir = path.join(__dirname, 'app/api/admin/companies');
if (!fs.existsSync(companiesDir)) fs.mkdirSync(companiesDir, { recursive: true });

const companiesProviderCode = `import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    if (auth.user.role !== 'SUPER_ADMIN' && auth.user.role !== 'SERVICE' && auth.user.role !== 'N8N_SERVICE') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: corsHeaders(req.headers.get('origin')) })
    }

    const companies = await prisma.company.findMany({
      where: { status: 'ATIVO' },
      select: { id: true, name: true, plan: true }
    })

    return NextResponse.json({ companies }, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('List Companies error:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders(req.headers.get('origin')) })
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
`;

fs.writeFileSync(path.join(companiesDir, 'route.ts'), companiesProviderCode);
console.log('Created: app/api/admin/companies/route.ts');
