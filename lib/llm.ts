const GROQ_BASE = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1'
const GROQ_KEY = process.env.GROQ_API_KEY
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama3-70b-8192'

if (!GROQ_KEY) {
  console.warn('[LLM] GROQ_API_KEY não configurada — funcionalidades de IA desabilitadas')
}

export async function callLLM(prompt: string): Promise<string> {
  return callLLMWithSystem('', prompt)
}

export async function callLLMWithSystem(system: string, user: string): Promise<string> {
  if (!GROQ_KEY) {
    throw new Error('Serviço de IA não configurado (GROQ_API_KEY ausente)')
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 90000)

  try {
    const messages = []
    if (system) messages.push({ role: 'system', content: system })
    messages.push({ role: 'user', content: user })

    const res = await fetch(`${GROQ_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Groq API error: ${res.status} - ${err}`)
    }

    const data = await res.json()
    return data.choices[0]?.message?.content || ''
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Serviço de IA temporariamente indisponível (timeout)')
    }
    throw new Error('Serviço de IA temporariamente indisponível')
  } finally {
    clearTimeout(timeout)
  }
}

export async function callLLMForJSON<T>(prompt: string): Promise<T> {
  const response = await callLLM(prompt)
  const jsonMatch = response.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Serviço de IA retornou formato inválido')
  }
  return JSON.parse(jsonMatch[0]) as T
}

export async function checkLLMHealth(): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const res = await fetch(`${GROQ_BASE}/models`, {
      headers: { 'Authorization': `Bearer ${GROQ_KEY}` },
      signal: controller.signal,
    })

    clearTimeout(timeout)
    return res.ok
  } catch {
    return false
  }
}
