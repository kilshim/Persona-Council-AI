export enum PersonaId {
  ANALYST = 'analyst',
  MARKETER = 'marketer',
  DESIGNER = 'designer',
  DEVELOPER = 'developer',
  INVESTOR = 'investor',
}

export interface Persona {
  id: PersonaId;
  name: string;
  role: string;
  avatar: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
  systemInstruction: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  senderId?: PersonaId; // Only if role is model
  content: string;
  timestamp: number;
  isThinking?: boolean;
}

export interface InsightReport {
  summary: string;
  actionItems: string[];
  consensus: string;
}

export type ChatMode = 'solo' | 'council';
