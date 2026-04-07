import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { corsHeaders } from '@/lib/cors';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authHeader = req.headers.get('authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing token' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) });
    }
    const token = authHeader.split(' ')[1];
    
    // Auth Check
    // Master token override for orchestrator
    const isMaster = token === process.env.SOLVEX_SERVICE_TOKEN;
    
    let targetCompanyId = null;

    if (isMaster) {
      const firstCompany = await prisma.company.findFirst();
      if (!firstCompany) return NextResponse.json({ error: 'No company found' }, { status: 404 });
      targetCompanyId = firstCompany.id;
    } else {
      const serviceToken = await prisma.serviceToken.findUnique({
          where: { token }
      });
      if (!serviceToken) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401, headers: corsHeaders(req.headers.get('origin')) });
      }
      targetCompanyId = serviceToken.companyId;
    }

    if (!body.reportText) {
      return NextResponse.json({ error: 'reportText is required' }, { status: 400, headers: corsHeaders(req.headers.get('origin')) });
    }

    const report = await prisma.weeklyReport.create({
      data: {
        companyId: targetCompanyId,
        reportText: body.reportText,
      }
    });

    return NextResponse.json({ success: true, report }, { headers: corsHeaders(req.headers.get('origin')) });
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: corsHeaders(req.headers.get('origin')) });
  }
}

export async function GET(req: NextRequest) {
  try {
    // Basic fake list auth for UI dashboard (normally we get from session)
    // To be simple, we just fetch reports for the first company in DB to match our mock session.
    const company = await prisma.company.findFirst();
    if (!company) {
       return NextResponse.json([], { headers: corsHeaders(req.headers.get('origin')) });
    }

    const reports = await prisma.weeklyReport.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    return NextResponse.json(reports, { headers: corsHeaders(req.headers.get('origin')) });
  } catch (error: any) {
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: corsHeaders(req.headers.get('origin')) });
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) });
}
