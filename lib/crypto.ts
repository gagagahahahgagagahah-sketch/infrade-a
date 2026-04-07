import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto'

const ALGORITHM = 'aes-256-cbc'
const IV_LENGTH = 16
const REQUIRED_KEY_LENGTH = 32 // 32 bytes = 64 hex chars for AES-256

function getKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY
  if (!key) {
    throw new Error('ENCRYPTION_KEY não configurada. Gere com: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"')
  }
  const rawKey = Buffer.from(key, 'hex')
  if (rawKey.length === REQUIRED_KEY_LENGTH) {
    return rawKey
  }
  // Backwards compatibility: derive 32-byte key via SHA-256 for shorter keys
  if (rawKey.length < REQUIRED_KEY_LENGTH) {
    console.warn(`[crypto] ENCRYPTION_KEY tem ${rawKey.length} bytes, esperado ${REQUIRED_KEY_LENGTH}. Usando SHA-256 para derivar chave. Atualize para uma chave de 64 hex chars.`)
    return createHash('sha256').update(key, 'hex').digest()
  }
  throw new Error(`ENCRYPTION_KEY inválida: ${rawKey.length} bytes (esperado ${REQUIRED_KEY_LENGTH}). Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
}

export function encrypt(text: string): string {
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, getKey(), iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return `${iv.toString('hex')}:${encrypted}`
}

export function decrypt(encryptedText: string): string {
  const [ivHex, encrypted] = encryptedText.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const decipher = createDecipheriv(ALGORITHM, getKey(), iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}
