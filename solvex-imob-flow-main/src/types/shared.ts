// shared.ts

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'AGENT';
export type Plan = 'STARTER' | 'GROWTH' | 'ENTERPRISE';
export type CompanyStatus = 'ATIVO' | 'SUSPENSO' | 'TRIAL' | 'EXCLUIDO';
export type LeadStage = 'NOVO' | 'ATENDIMENTO' | 'QUALIFICADO' | 'VISITA' | 'PROPOSTA' | 'FECHADO' | 'PERDIDO';
export type LeadTemperature = 'FRIO' | 'MORNO' | 'QUENTE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  companyId: string;
}

export interface Company {
  id: string;
  name: string;
  plan: Plan;
  status: CompanyStatus;
  iaEnabled: boolean;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  source: string;
  stage: LeadStage;
  temperature: LeadTemperature;
  lastContactAt: string;
  propertyId?: string;
  companyId: string;
  userId?: string;
  archived: boolean;
  messages?: Message[];
  vgvPotencial?: number;
}

export interface Message {
  id: string;
  content: string;
  sender: 'LEAD' | 'AGENT' | 'SOLVEX';
  createdAt: string;
}

export interface MediaFile {
  id: string;
  name: string;
  type: 'image' | 'video';
  url: string;
}

export interface Property {
  id: string;
  name: string;
  type: string;
  status: string;
  price: number;
  area?: number;
  bedrooms?: number;
  bathrooms?: number;
  parking?: number;
  address?: string;
  city?: string;
  state?: string;
  description?: string;
  media: any[];
}

export interface AgentSkill {
  companyId: string;
  skillType: string;
  type?: string; // Appended by frontend
  prompt: string;
  enabled: boolean;
  delaySeconds: number;
}
