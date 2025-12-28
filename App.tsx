
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import StatCard from './components/StatCard';
import Auth from './components/Auth';
import { View, Patient, User } from './types';
import { loadPatients, savePatients, generateMockPatients } from './db';
import { getAIClinicInsight, getPatientDiagnosisSummary } from './services/geminiService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell, LineChart, Line, ScatterChart, Scatter, ZAxis
} from 'recharts';

const COLORS = {
  blue: '#2563eb',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#ef4444',
  slate: '#64748b',
  indigo: '#6366f1'
};

const Layout: React.FC<{ user: User; onLogout: () => void }> = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [aiInsight, setAiInsight] = useState<string>("Analizando indicadores clave del centro médico...");
  const [notification, setNotification] = useState<{msg: string, type: 'success' | 'info'} | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBuffer, setEditBuffer] = useState<Partial<Patient>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const currentView = useMemo(() => {
    const path = location.pathname.replace('/', '');
    return (path || View.DASHBOARD) as View;
  }, [location.pathname]);

  useEffect(() => {
    setPatients(loadPatients());
  }, []);

  const showToast = (msg: string, type: 'success' | 'info' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleUpdatePatient = (id: string, updates: Partial<Patient>) => {
    const updated = patients.map(p => p.id === id ? { ...p, ...updates } : p);
    setPatients(updated);
    savePatients(updated);
  };

  const startEditing = (p: Patient) => {
    setEditingId(p.id);
    setEditBuffer({ ...p });
  };

  const saveEdit = () => {
    if (editingId) {
      handleUpdatePatient(editingId, editBuffer);
      setEditingId(null);
      showToast("Expediente actualizado.");
    }
  };

  const triggerAIDiagnosis = async (p: Patient) => {
    setAiLoadingId(p.id);
    const summary = await getPatientDiagnosisSummary(p);
    handleUpdatePatient(p.id, { clinicalNotes: `${p.clinicalNotes}\n\n--- RESUMEN IA ---\n${summary}` });
    setAiLoadingId(null);
    showToast("Diagnóstico IA generado.");
  };

  // --- DASHBOARD: No-Show Prediction ---
  const ClassificationDashboard = () => (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-8 rounded-[2rem] bg-white">
          <h3 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tighter">Probabilidad de Asistencia vs Factores Externos</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" dataKey="historyMissed" name="Faltas Previas" unit="" label={{ value: 'Historial Faltas', position: 'insideBottom', offset: -5 }} />
                <YAxis type="number" dataKey="riskScore" name="Score Riesgo" unit="%" scale="linear" label={{ value: 'Score Riesgo', angle: -90, position: 'insideLeft' }} />
                <ZAxis type="category" dataKey="weatherForecast" name="Clima" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Pacientes" data={patients.map(p => ({ historyMissed: p.historyMissed, riskScore: p.riskScore * 100, weatherForecast: p.weatherForecast, name: p.name }))} fill={COLORS.blue} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-4 text-[10px] font-bold text-slate-400 italic">El modelo detecta una correlación directa entre el historial de inasistencias y el pronóstico de clima adverso.</p>
        </div>
        <div className="grid grid-cols-1 gap-6">
          <div className="glass-card p-8 rounded-[2rem] bg-indigo-600 text-white">
             <h4 className="text-[11px] font-black uppercase tracking-widest text-indigo-200 mb-2">Clima de hoy: {patients[0]?.weatherForecast}</h4>
             <p className="text-2xl font-black">Impacto en Asistencia: {patients[0]?.weatherForecast === 'Tormenta' ? 'Alto (-25%)' : 'Bajo'}</p>
          </div>
          <div className="glass-card p-8 rounded-[2rem] bg-white border border-slate-100">
             <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Top Pacientes en Riesgo</h4>
             <div className="space-y-4">
                {patients.filter(p => p.riskScore > 0.7).slice(0, 3).map(p => (
                  <div key={p.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                     <span className="text-sm font-bold text-slate-700">{p.name}</span>
                     <span className="text-xs font-black text-rose-500">{(p.riskScore*100).toFixed(0)}%</span>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>
      <PatientListView filterType="risk" />
    </div>
  );

  // --- DASHBOARD: Dynamic Triage ---
  const TriageDashboard = () => (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-8 rounded-[2rem] bg-rose-50 border border-rose-100">
           <p className="text-[10px] font-black uppercase text-rose-500 tracking-widest mb-1">Alertas Críticas</p>
           <p className="text-4xl font-black text-rose-700">{patients.filter(p => p.urgencyLevel === 'Crítica').length}</p>
        </div>
        <div className="glass-card p-8 rounded-[2rem] bg-amber-50 border border-amber-100">
           <p className="text-[10px] font-black uppercase text-amber-500 tracking-widest mb-1">Prioridad Alta</p>
           <p className="text-4xl font-black text-amber-700">{patients.filter(p => p.urgencyLevel === 'Alta').length}</p>
        </div>
        <div className="glass-card p-8 rounded-[2rem] bg-blue-50 border border-blue-100">
           <p className="text-[10px] font-black uppercase text-blue-500 tracking-widest mb-1">Monitorización Activa</p>
           <p className="text-4xl font-black text-blue-700">{patients.filter(p => p.status === 'En Consulta').length}</p>
        </div>
      </div>
      <PatientListView filterType="triage" />
    </div>
  );

  // --- DASHBOARD: IA Schedule Optimization ---
  const OptimizationDashboard = () => (
    <div className="space-y-8 animate-fade-in">
      <div className="glass-card p-10 rounded-[2.5rem] bg-slate-900 text-white overflow-hidden relative">
         <div className="relative z-10 flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1">
              <h2 className="text-3xl font-black tracking-tighter uppercase mb-4 italic">Optimización de Agenda por Regresión</h2>
              <p className="text-slate-400 font-medium text-sm leading-relaxed">
                Nuestra IA analiza la complejidad histórica de cada diagnóstico para estimar el tiempo real de consulta, 
                reduciendo los tiempos de espera en sala hasta en un <span className="text-emerald-400 font-black">22%</span>.
              </p>
            </div>
            <div className="flex-1 w-full h-48 bg-white/5 rounded-[2rem] p-6 border border-white/10">
               <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={patients.slice(0, 10).map((p, i) => ({ t: i, val: p.estimatedTimeMinutes }))}>
                     <Line type="monotone" dataKey="val" stroke={COLORS.blue} strokeWidth={4} dot={{r: 4, fill: COLORS.blue}} />
                     <Tooltip contentStyle={{color: '#000'}} />
                  </LineChart>
               </ResponsiveContainer>
               <p className="text-[9px] text-center mt-2 text-slate-500 font-bold uppercase tracking-widest">Variabilidad de Tiempo Estimado (min)</p>
            </div>
         </div>
      </div>
      <PatientListView filterType="time" />
    </div>
  );

  // --- COMPONENT: Advanced Medical Table ---
  const PatientListView = ({ filterType }: { filterType: 'risk' | 'triage' | 'time' | 'all' }) => {
    const filtered = useMemo(() => {
      let base = patients.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
      if (filterType === 'risk') return base.sort((a, b) => b.riskScore - a.riskScore);
      if (filterType === 'triage') return base.sort((a, b) => {
        const order = { 'Crítica': 0, 'Alta': 1, 'Media': 2, 'Baja': 3 };
        return order[a.urgencyLevel] - order[b.urgencyLevel];
      });
      if (filterType === 'time') return base.sort((a, b) => b.estimatedTimeMinutes - a.estimatedTimeMinutes);
      return base;
    }, [filterType, patients, searchQuery]);

    return (
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
           <div className="relative flex-1 max-w-md">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300">🔍</span>
              <input 
                type="text" 
                placeholder="Identificar paciente por nombre o motivo..." 
                className="w-full pl-12 pr-6 py-3 bg-slate-50 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-blue-500/20 outline-none"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
           </div>
           <div className="flex gap-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registros: {filtered.length}</span>
           </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] border-b">
                <th className="px-8 py-5">Expediente Médico</th>
                <th className="px-8 py-5">Analítica Clínica</th>
                <th className="px-8 py-5">Triaje / Agenda</th>
                <th className="px-8 py-5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(p => {
                const isEditing = editingId === p.id;
                return (
                  <React.Fragment key={p.id}>
                    <tr 
                      onClick={() => !isEditing && setExpandedId(expandedId === p.id ? null : p.id)}
                      className={`hover:bg-slate-50/80 transition-all cursor-pointer ${expandedId === p.id ? 'bg-blue-50/30' : ''}`}
                    >
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-2 h-2 rounded-full ${
                            p.status === 'En Consulta' ? 'bg-emerald-500 animate-pulse' : 
                            p.status === 'En Espera' ? 'bg-amber-400' : 'bg-slate-300'
                          }`}></div>
                          <div>
                            <p className="text-sm font-black text-slate-800">{p.name}</p>
                            <p className="text-[10px] font-bold text-slate-400">{p.patientId} · {p.age} años · {p.insuranceProvider}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        {isEditing ? (
                          <input 
                            type="text" 
                            value={editBuffer.symptoms?.[0]} 
                            onClick={e => e.stopPropagation()}
                            onChange={e => setEditBuffer({...editBuffer, symptoms: [e.target.value]})}
                            className="w-full p-2 bg-white border border-blue-200 rounded-xl text-xs font-bold"
                          />
                        ) : (
                          <div>
                            <p className="text-xs font-bold text-slate-600 truncate max-w-[200px]">{p.symptoms[0]}</p>
                            {filterType === 'risk' && (
                              <p className="text-[10px] font-black text-rose-500 mt-1 uppercase">Score Riesgo: {(p.riskScore*100).toFixed(0)}%</p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-6">
                        {isEditing ? (
                          <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                            <select 
                              value={editBuffer.urgencyLevel} 
                              onChange={e => setEditBuffer({...editBuffer, urgencyLevel: e.target.value as any})}
                              className="p-2 bg-white border border-blue-200 rounded-xl text-xs font-bold"
                            >
                              <option>Baja</option><option>Media</option><option>Alta</option><option>Crítica</option>
                            </select>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1">
                             <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase w-max border ${
                                p.urgencyLevel === 'Crítica' ? 'bg-rose-50 text-rose-600 border-rose-100' : 
                                p.urgencyLevel === 'Alta' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-500 border-slate-100'
                             }`}>{p.urgencyLevel}</span>
                             <span className="text-[10px] font-bold text-slate-400">{p.appointmentTime} ({p.estimatedTimeMinutes} min est.)</span>
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                          {isEditing ? (
                            <button onClick={saveEdit} className="p-2 bg-emerald-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100">Guardar</button>
                          ) : (
                            <button onClick={() => startEditing(p)} className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 rounded-lg text-[10px] font-black transition-all">EDIT</button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedId === p.id && (
                      <tr className="bg-slate-50/50">
                        <td colSpan={4} className="px-12 py-10 border-b border-slate-100">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                            {/* Vitals Section */}
                            <div className="lg:col-span-4 space-y-6">
                              <h4 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Signos Vitales y Triaje</h4>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">P. Arterial</p>
                                  <p className="text-sm font-black text-slate-800">{p.vitals.bloodPressure} <span className="text-[10px] text-slate-400">mmHg</span></p>
                                </div>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Ritmo Cardíaco</p>
                                  <p className="text-sm font-black text-slate-800">{p.vitals.heartRate} <span className="text-[10px] text-slate-400">bpm</span></p>
                                </div>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Temperatura</p>
                                  <p className="text-sm font-black text-slate-800">{p.vitals.temperature.toFixed(1)} <span className="text-[10px] text-slate-400">°C</span></p>
                                </div>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Saturación O2</p>
                                  <p className="text-sm font-black text-slate-800">{p.vitals.oxygenSaturation} <span className="text-[10px] text-slate-400">%</span></p>
                                </div>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Peso / Altura</p>
                                  <p className="text-sm font-black text-slate-800">{p.vitals.weight}kg / {p.vitals.height}cm</p>
                                </div>
                                <div className="bg-white p-4 rounded-2xl border border-slate-200/50 shadow-sm">
                                  <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Seguro</p>
                                  <p className="text-sm font-black text-blue-600">{p.insuranceProvider}</p>
                                </div>
                              </div>
                            </div>

                            {/* Clinical Notes Section */}
                            <div className="lg:col-span-5 space-y-6">
                              <div className="flex justify-between items-center">
                                <h4 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Notas Clínicas y Evolución</h4>
                                <button 
                                  onClick={() => triggerAIDiagnosis(p)}
                                  disabled={aiLoadingId === p.id}
                                  className="text-[9px] font-black uppercase bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-blue-600 transition-all disabled:opacity-50"
                                >
                                  {aiLoadingId === p.id ? 'PROCESANDO...' : '🤖 RESUMEN IA'}
                                </button>
                              </div>
                              <div className="bg-white p-6 rounded-[2rem] border border-slate-200/50 min-h-[180px] shadow-sm relative overflow-hidden group">
                                <textarea 
                                  className="w-full h-full text-xs font-medium text-slate-600 leading-relaxed bg-transparent border-none focus:ring-0 resize-none"
                                  value={p.clinicalNotes}
                                  onChange={(e) => handleUpdatePatient(p.id, { clinicalNotes: e.target.value })}
                                  placeholder="Ingrese notas de evolución clínica..."
                                />
                                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <span className="text-[8px] font-black text-slate-300 uppercase italic">Edición Automática Activada</span>
                                </div>
                              </div>
                            </div>

                            {/* ML Insight Section */}
                            <div className="lg:col-span-3 space-y-6">
                               <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-widest">Predicciones ML</h4>
                               <div className="bg-slate-900 p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden">
                                  <div className="relative z-10 space-y-6">
                                     <div>
                                        <p className="text-[9px] font-black text-indigo-400 uppercase mb-1">Probabilidad Asistencia</p>
                                        <div className="flex items-center gap-4">
                                           <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                              <div className={`h-full ${p.riskScore > 0.6 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{width: `${(1-p.riskScore)*100}%`}}></div>
                                           </div>
                                           <span className="text-sm font-black">{((1-p.riskScore)*100).toFixed(0)}%</span>
                                        </div>
                                     </div>
                                     <div>
                                        <p className="text-[9px] font-black text-indigo-400 uppercase mb-1">Variables Clave</p>
                                        <div className="flex flex-wrap gap-2">
                                           <span className="px-2 py-1 bg-white/5 rounded-md text-[8px] font-bold">Historial: {p.historyMissed} faltas</span>
                                           <span className="px-2 py-1 bg-white/5 rounded-md text-[8px] font-bold">Clima: {p.weatherForecast}</span>
                                           <span className="px-2 py-1 bg-white/5 rounded-md text-[8px] font-bold">Día: {p.dayOfWeek}</span>
                                        </div>
                                     </div>
                                     <button className="w-full py-3 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-400 hover:text-white transition-all">Ver Detalle Analítico</button>
                                  </div>
                                  <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none">
                                     <span className="text-9xl italic font-black">AI</span>
                                  </div>
                               </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const MainDashboard = () => (
    <div className="space-y-8 animate-fade-in">
       <div className="bg-gradient-to-br from-blue-700 to-indigo-900 p-12 rounded-[3rem] shadow-2xl text-white relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-end gap-8">
             <div className="space-y-2">
                <h2 className="text-5xl font-black tracking-tighter">Panel de Gestión Médica</h2>
                <p className="text-blue-100 font-medium max-w-lg opacity-80 text-lg">Su consultorio está operando al <span className="text-white font-black underline decoration-emerald-400 underline-offset-4">92% de capacidad operativa</span>.</p>
             </div>
             <div className="flex gap-4">
                <button onClick={() => navigate('/classification')} className="px-6 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-2xl text-xs font-black uppercase tracking-widest transition-all border border-white/10">Analizar No-Shows</button>
                <button onClick={() => navigate('/triage')} className="px-6 py-4 bg-emerald-500 hover:bg-emerald-400 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-500/20">Iniciar Triaje</button>
             </div>
          </div>
          <div className="absolute -left-10 -top-10 opacity-10 text-[18rem] pointer-events-none italic font-black">MED</div>
       </div>
       
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Pacientes Programados" value={patients.length} icon="👨‍👩‍👧‍👦" trend="Hoy" trendUp />
          <StatCard title="Promedio de Consulta" value="28 min" icon="⏱️" />
          <StatCard title="Facturación Proyectada" value="$4,280.00" icon="💳" />
          <StatCard title="Score Eficiencia IA" value="8.4" icon="🌟" trend="Excl" trendUp />
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass-card p-10 rounded-[2.5rem] bg-white border border-slate-100 shadow-sm">
             <div className="flex justify-between items-center mb-10">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter italic">Distribución de Consultas por Complejidad</h3>
                <div className="flex gap-4 text-[10px] font-black uppercase text-slate-400">
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Sem Real</div>
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-200"></span> Sem Pasada</div>
                </div>
             </div>
             <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={[
                      { day: 'Lun', val: 12, prev: 10 }, { day: 'Mar', val: 19, prev: 22 }, { day: 'Mie', val: 15, prev: 14 },
                      { day: 'Jue', val: 22, prev: 18 }, { day: 'Vie', val: 30, prev: 25 }, { day: 'Sab', val: 10, prev: 8 }
                   ]}>
                      <defs>
                        <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                           <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="val" stroke="#2563eb" strokeWidth={5} fill="url(#grad1)" />
                      <Area type="monotone" dataKey="prev" stroke="#cbd5e1" strokeWidth={2} strokeDasharray="5 5" fill="none" />
                   </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
          <div className="glass-card p-10 rounded-[2.5rem] bg-slate-900 text-white flex flex-col justify-between shadow-2xl border border-slate-800">
             <div>
                <div className="flex items-center gap-3 mb-8">
                   <div className="w-10 h-10 bg-blue-600/20 rounded-2xl flex items-center justify-center border border-blue-500/30">
                      <span className="text-xl">🤖</span>
                   </div>
                   <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Asistente Operativo IA</p>
                </div>
                <p className="text-xl font-medium leading-relaxed italic opacity-90 text-slate-100">"{aiInsight}"</p>
             </div>
             <div className="space-y-6">
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Recomendación Prioritaria</p>
                   <p className="text-xs font-bold leading-tight text-emerald-400">Revisar pacientes con Score Riesgo > 85% para contacto preventivo telefónico.</p>
                </div>
                <button 
                  onClick={() => {
                    setAiInsight("Analizando tendencias de flujo y carga de trabajo...");
                    refreshAIInsights(patients);
                  }} 
                  className="w-full py-4 bg-white hover:bg-blue-400 text-slate-900 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-white/5"
                >
                  Regenerar Analítica de IA
                </button>
             </div>
          </div>
       </div>
    </div>
  );

  const refreshAIInsights = useCallback(async (currentPatients: Patient[]) => {
    if (currentPatients.length > 0) {
      const insight = await getAIClinicInsight(currentPatients.slice(0, 8));
      setAiInsight(insight || "Optimizando flujo de atención para hoy...");
    }
  }, []);

  return (
    <div className="min-h-screen flex bg-[#fbfcfd]">
      <Sidebar currentView={currentView} setView={(v) => navigate(`/${v}`)} user={user} onLogout={onLogout} />
      <main className="flex-1 ml-64 p-12 min-w-0">
        {notification && (
          <div className="fixed top-12 right-12 z-[120] animate-fade-in bg-slate-900 text-white px-8 py-5 rounded-[2rem] shadow-2xl border border-white/10 flex items-center gap-4">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <p className="text-[10px] font-black uppercase tracking-widest leading-none">{notification.msg}</p>
          </div>
        )}

        <header className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-6">
             <div className="w-2 h-12 bg-blue-600 rounded-full shadow-xl shadow-blue-500/40"></div>
             <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">
                  {currentView === View.DASHBOARD ? "Consola Maestra" : 
                   currentView === View.CLASSIFICATION ? "Análisis No-Show" :
                   currentView === View.TRIAGE ? "Centro de Triaje" : "Optimización de Agenda"}
                </h1>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1.5 flex items-center gap-2">
                   <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                   Sistema Operativo Hospitalario · SmartClinic v4.2 PRO
                </p>
             </div>
          </div>
          <div className="flex items-center gap-6 border-l pl-10 border-slate-200/50">
             <div className="text-right space-y-0.5">
                <p className="text-sm font-black text-slate-800 tracking-tight">{user.fullName}</p>
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest opacity-80">{user.role}</p>
             </div>
             <div className="w-14 h-14 rounded-2xl bg-slate-900 flex items-center justify-center text-white font-black text-xl shadow-2xl shadow-slate-200 border-4 border-white">
               {user.fullName.charAt(0)}
             </div>
          </div>
        </header>

        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<MainDashboard />} />
          <Route path="/classification" element={<ClassificationDashboard />} />
          <Route path="/triage" element={<TriageDashboard />} />
          <Route path="/prediction" element={<OptimizationDashboard />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sc_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogin = (u: User) => {
    localStorage.setItem('sc_current_user', JSON.stringify(u));
    setUser(u);
  };

  const handleLogout = () => {
    localStorage.removeItem('sc_current_user');
    setUser(null);
  };

  return (
    <HashRouter>
      {!user ? (
        <Auth onLogin={handleLogin} />
      ) : (
        <Layout user={user} onLogout={handleLogout} />
      )}
    </HashRouter>
  );
};

export default App;
