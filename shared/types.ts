/**
 * Solvex IMOB — Tipos Compartilhados
 * 
 * Este arquivo contém todas as interfaces e enums compartilhados
 * entre o backend (Next.js), frontend (React) e n8n.
 * 
 * ⚠️ MANTER SINCRONIZADO com prisma/schema.prisma
 */

// ── Enums ──────────────────────────────────────────────────

export enum Plan { STARTER = 'STARTER', GROWTH = 'GROWTH', ENTERPRISE = 'ENTERPRISE' }
export enum CompanyStatus { ATIVO = 'ATIVO', SUSPENSO = 'SUSPENSO', TRIAL = 'TRIAL' }
export enum UserRole { SUPER_ADMIN = 'SUPER_ADMIN', ADMIN = 'ADMIN', AGENT = 'AGENT' }
export enum LeadSource { WHATSAPP = 'WHATSAPP', INSTAGRAM = 'INSTAGRAM', FACEBOOK = 'FACEBOOK', GOOGLE = 'GOOGLE', PORTAL = 'PORTAL', INDICACAO = 'INDICACAO', MANUAL = 'MANUAL' }
export enum LeadStage { NOVO = 'NOVO', EM_CONTATO = 'EM_CONTATO', QUALIFICADO = 'QUALIFICADO', AGENDAMENTO = 'AGENDAMENTO', PROPOSTA = 'PROPOSTA', NEGOCIACAO = 'NEGOCIACAO', GANHO = 'GANHO', PERDIDO = 'PERDIDO' }
export enum Temperature { FRIO = 'FRIO', MORNO = 'MORNO', QUENTE = 'QUENTE' }
export enum Priority { BAIXA = 'BAIXA', MEDIA = 'MEDIA', ALTA = 'ALTA' }
export enum MessageSender { LEAD = 'LEAD', SOLVEX = 'SOLVEX', HUMAN = 'HUMAN' }
export enum SolvexSkill { QUALIFICACAO = 'QUALIFICACAO', AGENDAMENTO = 'AGENDAMENTO', FOLLOW_UP = 'FOLLOW_UP' }
export enum PropertyType { APARTAMENTO = 'APARTAMENTO', CASA = 'CASA', COMERCIAL = 'COMERCIAL', TERRENO = 'TERRENO', COBERTURA = 'COBERTURA' }
export enum PropertyStatus { LANCAMENTO = 'LANCAMENTO', EM_OBRAS = 'EM_OBRAS', PRONTO = 'PRONTO', ENCERRADO = 'ENCERRADO' }

// ── Interfaces de Resposta API ─────────────────────────────

export interface Company {
  id: string
  name: string
  plan: Plan
  status: CompanyStatus
  iaEnabled: boolean
  createdAt: string
  updatedAt: string
}

export interface User {
  id: string
  email: string
  name: string
  role: UserRole | string
  companyId: string
  firstAccess: boolean
}

export interface Lead {
  id: string
  companyId: string
  assignedTo?: string | null
  propertyId?: string | null
  name: string
  phone: string
  email?: string | null
  source: LeadSource
  stage: LeadStage
  temperature: Temperature
  priority: Priority
  vgvPotencial?: number | null
  lastContactAt?: string | null
  notes?: string | null
  archived: boolean
  createdAt: string
  updatedAt: string
  // Includes
  property?: { name: string } | null
  user?: { name: string } | null
  messages?: Message[]
}

export interface Message {
  id: string
  leadId: string
  sender: MessageSender
  content: string
  skill?: SolvexSkill | null
  createdAt: string
}

export interface Property {
  id: string
  companyId: string
  name: string
  type: PropertyType
  status: PropertyStatus
  city: string
  neighborhood: string
  totalUnits: number
  availableUnits: number
  averageTicket: number
  pricePerSqm?: number | null
  minArea?: number | null
  maxArea?: number | null
  minBedrooms?: number | null
  maxBedrooms?: number | null
  parkingSpots?: number | null
  features: string[]
  mediaUrls: Record<string, unknown>
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface AgentSkill {
  id: string
  companyId: string
  skillType: SolvexSkill
  enabled: boolean
  prompt: string
  delaySeconds: number
  createdAt: string
  updatedAt: string
}

// ── Interfaces de Request/Response ─────────────────────────

export interface PaginatedResponse<T> {
  total: number
  page: number
  limit: number
  totalPages: number
  [key: string]: T[] | number // leads, properties, etc.
}

export interface LeadsResponse extends PaginatedResponse<Lead> {
  leads: Lead[]
}

export interface PropertiesResponse extends PaginatedResponse<Property> {
  properties: Property[]
}

export interface MessagesResponse {
  messages: Message[]
  total: number
}

export interface CreateLeadRequest {
  name: string
  phone: string
  email?: string
  source: LeadSource
  stage?: LeadStage
  temperature?: Temperature
  priority?: Priority
  vgvPotencial?: number
  propertyId?: string
  notes?: string
  companyId?: string // Apenas ADMIN/SERVICE
}

export interface UpdateLeadRequest {
  stage?: LeadStage
  temperature?: Temperature
  priority?: Priority
  vgvPotencial?: number | null
  propertyId?: string | null
  notes?: string | null
  assignedTo?: string | null
  lastContactAt?: string | null
}

export interface CreateMessageRequest {
  content: string
  sender: MessageSender
  skill?: SolvexSkill
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  accessToken: string
}

export interface ApiError {
  error: string
  details?: unknown
}
