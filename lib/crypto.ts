import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto'

// ── AES-256-GCM (authenticated encryption) ───────────────────────────────────
// Format: <iv_hex>:<auth_tag_hex>:<ciphertext_hex>  (3 segments)
// Legacy AES-256-CBC format: <iv_hex>:<ciphertext_hex>  (2 segments — decrypt-only)

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12   // 96-bit IV recommended for GCM
const TAG_LENGTH = 16  // 128-bit auth tag
const REQUIRED_KEY_LENGTH = 32

function getKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY
  if (!key) {
    throw new Error(
      'ENCRYPTION_KEY não configurada. Gere com: openssl rand -hex 32'
    )
  }
  const rawKey = Buffer.from(key, 'hex')
  if (rawKey.length === REQUIRED_KEY_LENGTH) return rawKey
  // Backwards compat: short key → derive via SHA-256
  if (rawKey.length < REQUIRED_KEY_LENGTH) {
    return createHash('sha256').update(key, 'hex').digest()
  }
  throw new Error(
    `ENCRYPTION_KEY inválida: ${rawKey.length} bytes (esperado ${REQUIRED_KEY_LENGTH})`
  )
}

export function encrypt(text: string): string {
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, getKey(), iv) as ReturnType<typeof createCipheriv> & {
    getAuthTag(): Buffer
  }
  let ciphertext = cipher.update(text, 'utf8', 'hex')
  ciphertext += cipher.final('hex')
  const tag = (cipher as any).getAuthTag() as Buffer
  return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext}`
}

export function decrypt(encryptedText: string): string {
  const parts = encryptedText.split(':')

  if (parts.length === 3) {
    // GCM format
    const [ivHex, tagHex, ciphertext] = parts
    const iv = Buffer.from(ivHex, 'hex')
    const tag = Buffer.from(tagHex, 'hex')
    const decipher = createDecipheriv(ALGORITHM, getKey(), iv) as ReturnType<typeof createDecipheriv> & {
      setAuthTag(tag: Buffer): void
    }
    ;(decipher as any).setAuthTag(tag)
    let decrypted = decipher.update(ciphertext, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  }

  if (parts.length === 2) {
    // Legacy AES-256-CBC — decrypt-only path for migration
    const [ivHex, ciphertext] = parts
    const iv = Buffer.from(ivHex, 'hex')
    const decipher = createDecipheriv('aes-256-cbc', getKey(), iv)
    let decrypted = decipher.update(ciphertext, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  }

  throw new Error('Formato de ciphertext inválido')
}
