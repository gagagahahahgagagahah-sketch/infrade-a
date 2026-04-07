import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, comparePassword } from '@/lib/auth'
import { authenticate } from '@/lib/middleware'
import { corsHeaders } from '@/lib/cors'
import { z } from 'zod'

const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6),
})

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticate(req)
    if (auth instanceof NextResponse) return auth

    const body = await req.json()
    const { currentPassword, newPassword } = changePasswordSchema.parse(body)

    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { passwordHash: true, firstAccess: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404, headers: corsHeaders(req.headers.get('origin')) }
      )
    }

    if (!user.firstAccess && currentPassword) {
      const valid = await comparePassword(currentPassword, user.passwordHash)
      if (!valid) {
        return NextResponse.json(
          { error: 'Senha atual incorreta' },
          { status: 400, headers: corsHeaders(req.headers.get('origin')) }
        )
      }
    }

    const newHash = await hashPassword(newPassword)
    await prisma.user.update({
      where: { id: auth.user.id },
      data: { passwordHash: newHash, firstAccess: false },
    })

    await prisma.auditLog.create({
      data: {
        companyId: auth.companyId,
        userId: auth.user.id,
        action: 'UPDATE',
        resource: 'User',
        resourceId: auth.user.id,
        changes: { field: 'password' },
      },
    })

    return NextResponse.json(
      { message: 'Senha alterada com sucesso' },
      { headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.issues },
        { status: 400, headers: corsHeaders(req.headers.get('origin')) }
      )
    }
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
