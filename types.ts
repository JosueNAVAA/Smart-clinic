
export interface User {
  username: string;
  password?: string;
  fullName: string;
  role: string;
}

export interface VitalSigns {
  bloodPressure: string;
  heartRate: number;
  temperature: number;
  weight: number;
  height: number;
  oxygenSaturation: number;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  symptoms: string[];
  lastVisit: string;
  riskScore: number; 
  urgencyLevel: 'Baja' | 'Media' | 'Alta' | 'Crítica';
  estimatedTimeMinutes: number;
  appointmentTime: string;
  dayOfWeek: string;
  weatherForecast: 'Soleado' | 'Lluvioso' | 'Nublado' | 'Tormenta';
  historyMissed: number;
  vitals: VitalSigns;
  status: 'En Espera' | 'En Consulta' | 'Finalizado' | 'Cancelado';
  clinicalNotes: string;
  insuranceProvider: string;
  patientId: string; // ID interno de la clínica
}

export enum View {
  DASHBOARD = 'dashboard',
  CLASSIFICATION = 'classification',
  TRIAGE = 'triage',
  PREDICTION = 'prediction',
  HISTORY = 'history'
}

export enum AuthView {
  LOGIN = 'login',
  REGISTER = 'register',
  AUTHENTICATED = 'authenticated'
}
