
import { Patient, User } from './types';

const symptomsList = [
  "Cefalea tensional severa", "Insuficiencia respiratoria leve", "Lumbalgia crónica", "Control de Diabetes Mellitus II", "Dolor precordial",
  "Fiebre de origen desconocido", "Seguimiento Post-Quirúrgico", "Evaluación Pediátrica", "Crisis Hipertensiva", "Asma Bronquial"
];

const names = [
  "Juan Pérez", "María García", "Roberto Sánchez", "Elena Rodríguez", "Luis Martínez",
  "Sofía Castro", "Marcos Vaca", "Isabella Reyes", "David Jiménez", "Amira López",
  "Carlos Ruiz", "Carmen Ortiz", "Andrés Mendoza", "Lucía Velez", "Gabriel Sosa"
];

const weatherTypes: ('Soleado' | 'Lluvioso' | 'Nublado' | 'Tormenta')[] = ['Soleado', 'Lluvioso', 'Nublado', 'Tormenta'];
const urgencyTypes: ('Baja' | 'Media' | 'Alta' | 'Crítica')[] = ['Baja', 'Media', 'Alta', 'Crítica'];
const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const insurance = ['MedPlus', 'SaludTotal', 'GNP Seguros', 'Particular', 'AXA'];

export const generateMockPatients = (count: number): Patient[] => {
  return Array.from({ length: count }, (_, i) => {
    const historyMissed = Math.floor(Math.random() * 8);
    const weather = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
    const weight = 50 + Math.floor(Math.random() * 60);
    const height = 150 + Math.floor(Math.random() * 40);
    
    let risk = (historyMissed * 0.12) + (weather === 'Tormenta' ? 0.3 : weather === 'Lluvioso' ? 0.15 : 0);
    risk = Math.min(Math.max(risk + (Math.random() * 0.2), 0.05), 0.95);

    return {
      id: `p-${i}-${Math.random().toString(36).substr(2, 9)}`,
      patientId: `NHC-${2024000 + i}`,
      name: names[i % names.length] + " " + String.fromCharCode(65 + Math.floor(Math.random() * 26)) + ".",
      age: 12 + Math.floor(Math.random() * 75),
      symptoms: [symptomsList[Math.floor(Math.random() * symptomsList.length)]],
      lastVisit: new Date(Date.now() - Math.random() * 10000000000).toISOString().split('T')[0],
      riskScore: risk,
      urgencyLevel: urgencyTypes[Math.floor(Math.random() * urgencyTypes.length)],
      estimatedTimeMinutes: 15 + Math.floor(Math.random() * 45),
      appointmentTime: `${9 + Math.floor(i/2)}:${i % 2 === 0 ? '00' : '30'}`,
      dayOfWeek: days[Math.floor(Math.random() * days.length)],
      weatherForecast: weather,
      historyMissed,
      status: 'En Espera',
      insuranceProvider: insurance[Math.floor(Math.random() * insurance.length)],
      clinicalNotes: "Paciente con antecedentes de patología crónica. Refiere exacerbación de síntomas en las últimas 48 horas. Requiere monitorización hemodinámica y revisión de paraclínicos.",
      vitals: {
        bloodPressure: `${110 + Math.floor(Math.random() * 40)}/${70 + Math.floor(Math.random() * 25)}`,
        heartRate: 65 + Math.floor(Math.random() * 45),
        temperature: 36.2 + Math.random() * 2.2,
        weight: weight,
        height: height,
        oxygenSaturation: 92 + Math.floor(Math.random() * 8)
      }
    };
  });
};

export const savePatients = (patients: Patient[]) => {
  localStorage.setItem('sc_patients', JSON.stringify(patients));
};

export const loadPatients = (): Patient[] => {
  const saved = localStorage.getItem('sc_patients');
  if (saved) return JSON.parse(saved);
  const initial = generateMockPatients(18);
  savePatients(initial);
  return initial;
};

export const getUsers = (): User[] => {
  const saved = localStorage.getItem('sc_users');
  return saved ? JSON.parse(saved) : [];
};

export const saveUser = (user: User) => {
  const users = getUsers();
  users.push(user);
  localStorage.setItem('sc_users', JSON.stringify(users));
};
