import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkLLMHealth } from '@/lib/llm'
import { corsHeaders } from '@/lib/cors'

/**
 * Health Check Endpoint — GET /api/health
 * 
 * Verifica conectividade com DB, LLM, Redis, e variáveis críticas.
 * Uso: Monitoramento externo (UptimeRobot, Vercel Cron, healthchecks.io)
 */
export async function GET(req: NextRequest) {
  const start = Date.now()

  try {
    const checks: Record<string, { status: string; details?: string }> = {}

    // Check 1: Database
    try {
      await prisma.$queryRaw`SELECT 1`
      checks.database = { status: 'ok' }
    } catch (err) {
      checks.database = { status: 'error', details: (err as Error).message }
    }

    // Check 2: LLM (Groq)
    try {
      const llmOk = await checkLLMHealth()
      checks.llm = { status: llmOk ? 'ok' : 'error' }
    } catch {
      checks.llm = { status: 'error', details: 'LLM unreachable' }
    }

    // Check 3: Critical env vars
    const requiredEnvs = ['JWT_SECRET', 'DATABASE_URL']
    const missingEnvs = requiredEnvs.filter(v => !process.env[v])
    checks.environment = missingEnvs.length === 0
      ? { status: 'ok' }
      : { status: 'error', details: `Missing: ${missingEnvs.join(', ')}` }

    // Check 4: Optional integrations
    const optionalEnvs = ['REDIS_URL', 'GROQ_API_KEY', 'MEGAAPI_TOKEN', 'N8N_BASE_URL']
    const missingOptional = optionalEnvs.filter(v => !process.env[v])
    checks.integrations = missingOptional.length === 0
      ? { status: 'ok' }
      : { status: 'warning', details: `Not configured: ${missingOptional.join(', ')}` }

    const hasError = Object.values(checks).some(c => c.status === 'error')
    const latencyMs = Date.now() - start

    return NextResponse.json(
      {
        status: hasError ? 'unhealthy' : 'healthy',
        version: '2.3.0',
        timestamp: new Date().toISOString(),
        latencyMs,
        checks,
      },
      { status: hasError ? 503 : 200, headers: corsHeaders(req.headers.get('origin')) }
    )
  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json(
      { status: 'error', timestamp: new Date().toISOString(), latencyMs: Date.now() - start },
      { status: 500, headers: corsHeaders(req.headers.get('origin')) }
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return new Response(null, { headers: corsHeaders(req.headers.get('origin')) })
}
