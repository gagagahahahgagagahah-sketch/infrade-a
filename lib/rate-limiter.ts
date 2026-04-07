/**
 * Rate Limiter — Funcional em serverless E multi-instância
 * 
 * Estratégia híbrida:
 * - Se REDIS_URL está configurado → usa Redis (produção)
 * - Se não → fallback para Map em memória (dev local)
 */

// ── Fallback: Map em Memória (dev) ─────────────────────────
const memoryMap = new Map<string, { count: number; resetTime: number }>()

function rateLimitMemory(
  identifier: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now()
  const entry = memoryMap.get(identifier)

  if (!entry || now > entry.resetTime) {
    memoryMap.set(identifier, { count: 1, resetTime: now + windowMs })
    return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs }
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetIn: entry.resetTime - now }
  }

  entry.count++
  return { allowed: true, remaining: maxRequests - entry.count, resetIn: entry.resetTime - now }
}

// ── Redis Rate Limiter (produção) ──────────────────────────
let redisClient: any = null
let redisInitAttempted = false

async function getRedisClient() {
  if (redisClient) return redisClient
  if (redisInitAttempted) return null
  redisInitAttempted = true

  const redisUrl = process.env.REDIS_URL
  if (!redisUrl) return null

  try {
    // Dynamic require to avoid breaking if ioredis is not installed
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Redis = require('ioredis')
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      connectTimeout: 3000,
    })
    await redisClient.connect()
    console.log('[RateLimit] Redis conectado para rate limiting')
    return redisClient
  } catch (err) {
    console.warn('[RateLimit] Redis indisponível, usando fallback em memória:', (err as Error).message)
    return null
  }
}

async function rateLimitRedis(
  identifier: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  const redis = await getRedisClient()
  if (!redis) return rateLimitMemory(identifier, maxRequests, windowMs)

  try {
    const key = `rl:${identifier}`
    const current = await redis.incr(key)
    if (current === 1) {
      await redis.pexpire(key, windowMs)
    }
    const ttl = await redis.pttl(key)
    return {
      allowed: current <= maxRequests,
      remaining: Math.max(0, maxRequests - current),
      resetIn: ttl > 0 ? ttl : windowMs,
    }
  } catch {
    // Se Redis falhar no meio, fallback
    return rateLimitMemory(identifier, maxRequests, windowMs)
  }
}

// ── Export unificado ───────────────────────────────────────
export function rateLimit(
  identifier: string,
  maxRequests: number = 60,
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetIn: number } | Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  // Se REDIS_URL configurado, tenta usar Redis (async)
  if (process.env.REDIS_URL) {
    return rateLimitRedis(identifier, maxRequests, windowMs)
  }
  // Dev local: sync em memória
  return rateLimitMemory(identifier, maxRequests, windowMs)
}

// Cleanup para dev com memória
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of memoryMap) {
    if (now > entry.resetTime) {
      memoryMap.delete(key)
    }
  }
}, 300000)
