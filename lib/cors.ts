const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL || 'http://localhost:8080',
  process.env.ALLOWED_ORIGIN || '',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://localhost:8080',
].filter(Boolean)

export function corsHeaders(origin?: string | null): Record<string, string> {
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin || '')
    ? origin
    : ALLOWED_ORIGINS[0]

  return {
    // Never use '*' with credentials: browsers reject '*' + Allow-Credentials: true
    'Access-Control-Allow-Origin': allowedOrigin || ALLOWED_ORIGINS[0] || 'http://localhost:3000',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cookie, X-Service-Auth',
    'Access-Control-Allow-Credentials': 'true',
  }
}
