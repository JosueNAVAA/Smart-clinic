
import { GoogleGenAI } from "@google/genai";
import { Patient } from "../types";

const ai = new GoogleGenAI({apiKey: process.env.API_KEY});

export const getAIClinicInsight = async (patients: Patient[]) => {
  try {
    const summary = patients.map(p => 
      `${p.name} (Riesgo: ${(p.riskScore * 100).toFixed(0)}%, Urgencia: ${p.urgencyLevel}, Síntomas: ${p.symptoms.join(", ")})`
    ).join("\n");

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analiza estos pacientes de la clínica y proporciona un resumen ejecutivo profesional y conciso (máximo 3 puntos) sobre la optimización de las operaciones clínicas en ESPAÑOL:
      ${summary}`,
      config: {
        temperature: 0.7,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Error de Gemini:", error);
    return "Error al generar perspectivas clínicas de IA.";
  }
};

export const getPatientDiagnosisSummary = async (patient: Patient) => {
  try {
    const vitalsStr = `TA: ${patient.vitals.bloodPressure}, FC: ${patient.vitals.heartRate}bpm, Temp: ${patient.vitals.temperature}°C, SpO2: ${patient.vitals.oxygenSaturation}%, Peso: ${patient.vitals.weight}kg, Altura: ${patient.vitals.height}cm`;
    const prompt = `Actúa como un asistente médico experto. Proporciona un resumen de diagnóstico clínico y recomendaciones para el siguiente paciente basado en sus datos actuales. Sé profesional, preciso y breve. Idioma: ESPAÑOL.
    
    PACIENTE: ${patient.name} (${patient.age} años)
    SÍNTOMAS: ${patient.symptoms.join(", ")}
    SIGNOS VITALES: ${vitalsStr}
    NOTAS: ${patient.clinicalNotes}
    URGENCIA: ${patient.urgencyLevel}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.4,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Error de Gemini:", error);
    return "No se pudo generar el diagnóstico por IA en este momento.";
  }
};
