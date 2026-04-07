import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

const _JWT_SECRET = process.env.JWT_SECRET
if (!_JWT_SECRET || _JWT_SECRET.length < 32) {
  throw new Error('[SOLVEX] JWT_SECRET não configurado ou muito curto (mínimo 32 caracteres). Configure no .env')
}
const JWT_SECRET: string = _JWT_SECRET
const JWT_ISSUER = 'SOLVEX_IMOB'

export interface TokenPayload {
  userId: string
  email: string
  role: string
  companyId: string
  service?: string
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '24h',
    issuer: JWT_ISSUER,
  })
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '30d',
    issuer: JWT_ISSUER,
  })
}

export function generateServiceToken(payload: TokenPayload, expiresIn: string): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: expiresIn as any,
    issuer: JWT_ISSUER,
  })
}

export function validateToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER })
    return decoded as TokenPayload
  } catch {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
