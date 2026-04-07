import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/middleware';
import { corsHeaders } from '@/lib/cors';

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticate(req);
    if (auth instanceof NextResponse) return auth;

    // Return current session details decoded from JWT
    return NextResponse.json(
      {
        user: {
          id: auth.user.id,
          name: auth.user.name,
          email: auth.user.email,
          role: auth.user.role,
        },
        companyId: auth.companyId,
      },
      { headers: corsHeaders(req.headers.get('origin')) }
    );
  } catch (error) {
    console.error('Auth /me error:', error);
    return NextResponse.json(
      { error: 'Erro ao validar sessão' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    );
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) });
}
