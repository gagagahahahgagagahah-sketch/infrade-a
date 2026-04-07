import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const toggleSchema = z.object({
  enabled: z.boolean(),
})

export async function PATCH(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const { enabled } = toggleSchema.parse(body)

    await prisma.company.update({
      where: { id: auth.companyId },
      data: { iaEnabled: enabled },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'Company',
        resourceId: auth.companyId,
        changes: { iaEnabled: enabled },
      },
    })

    return NextResponse.json(
      { iaEnabled: enabled },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    console.error('Toggle error:', error)
    return NextResponse.json(
      { error: 'Erro ao alterar IA' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
