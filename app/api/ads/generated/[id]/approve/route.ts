import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { updateGPAfterAdApproved } from '@/lib/gp-sync'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const { id } = await params

    const ad = await prisma.generatedAd.findFirst({
      where: { id, companyId: auth.companyId },
    })

    if (!ad) {
      return NextResponse.json(
        { error: 'Anúncio não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    const updated = await prisma.generatedAd.update({
      where: { id },
      data: {
        status: 'APROVADO',
        publishedAt: new Date(),
      },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'GeneratedAd',
        resourceId: id,
        changes: { status: 'APROVADO' },
      },
    })

    updateGPAfterAdApproved(auth.companyId, id).catch(err =>
      console.error('GP sync error (non-blocking):', err)
    )

    return NextResponse.json(updated, { headers: corsHeaders(req.headers.get('origin')) })
  } catch (error) {
    console.error('Approve ad error:', error)
    return NextResponse.json(
      { error: 'Erro ao aprovar anúncio' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
