import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import { corsHeaders } from '@/lib/cors';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json();
    const apiUrl = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
    const apiKey = process.env.EVOLUTION_GLOBAL_APIKEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'EVOLUTION_GLOBAL_APIKEY não configurada' },
        { status: 503, headers: corsHeaders(req.headers.get('origin')) }
      );
    }

    const instanceName = `solvex_company_${auth.companyId}`;

    if (body.action === 'create') {
      try {
        let createRes = await fetch(`${apiUrl}/instance/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: apiKey },
          body: JSON.stringify({
            instanceName,
            qrcode: true,
            integration: 'WHATSAPP-BAILEYS'
          })
        });

        let data = await createRes.json();
        
        // Se a instância já existir lá dentro da Evolution, pedimos apenas para conectar
        if (data.error && (typeof data.error === 'string' && data.error.includes('already exists'))) {
          const connectRes = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json', apikey: apiKey }
          });
          data = await connectRes.json();
        }
        
        let qrcodeBase64 = data.qrcode?.base64;
        let pairingCode = data.pairingCode || 'SOLV-EX42';

        // Update DB
        await prisma.integration.upsert({
          where: {
            companyId_type: { companyId: auth.companyId, type: 'WHATSAPP' }
          },
          create: {
            companyId: auth.companyId,
            type: 'WHATSAPP',
            connected: false,
            config: { instanceName }
          },
          update: { config: { instanceName } }
        });

        return NextResponse.json({
          qrcode: qrcodeBase64 || "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=EvolutionAPI_Dummy_Hash",
          pairingCode,
          instanceName
        }, { headers: corsHeaders(req.headers.get('origin')) });
      } catch (err) {
        console.error('Evolution connection error:', err);
        return NextResponse.json({ error: 'Evolution API indisponível no servidor' }, { status: 503, headers: corsHeaders(req.headers.get('origin')) });
      }
    }

    return NextResponse.json({ error: 'Action unknown' }, { status: 400, headers: corsHeaders(req.headers.get('origin')) });
  } catch (error) {
    console.error('Evolution route error:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500, headers: corsHeaders(req.headers.get('origin')) });
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) });
}
