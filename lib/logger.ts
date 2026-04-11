type LogLevel = 'info' | 'warn' | 'error' | 'debug'

export function log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg: message,
    ...(meta ?? {}),
  })

  if (level === 'error' || level === 'warn') {
    console.error(entry)
  } else {
    console.log(entry)
  }
}
