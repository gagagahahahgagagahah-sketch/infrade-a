const isProd = process.env.NODE_ENV === 'production'

// In production: read from env vars only (no localhost).
// In development: also allow common local ports.
function buildAllowedOrigins(): string[] {
  const origins: string[] = []

  const fromEnv = [
    process.env.FRONTEND_URL,
    ...(process.env.ALLOWED_ORIGINS ?? '').split(','),
  ]
  for (const o of fromEnv) {
    const trimmed = o?.trim()
    if (trimmed) origins.push(trimmed)
  }

  if (!isProd) {
    origins.push(
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:5173',
      'http://localhost:8080'
    )
  }

  return [...new Set(origins.filter(Boolean))]
}

const ALLOWED_ORIGINS = buildAllowedOrigins()

export function corsHeaders(origin?: string | null): Record<string, string> {
  const requestOrigin = origin || ''
  const allowedOrigin = ALLOWED_ORIGINS.includes(requestOrigin)
    ? requestOrigin
    : (ALLOWED_ORIGINS[0] ?? '')

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie, X-Service-Auth',
    'Access-Control-Allow-Credentials': 'true',
  }
}
