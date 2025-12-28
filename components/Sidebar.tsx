
import React from 'react';
import { NavLink } from 'react-router-dom';
import { View, User } from '../types';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  user: User | null;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ user, onLogout }) => {
  const items = [
    { id: View.DASHBOARD, label: 'Resumen Global', icon: '📊', path: '/dashboard' },
    { id: View.CLASSIFICATION, label: 'Predicción Faltas', icon: '🎯', path: '/classification' },
    { id: View.TRIAGE, label: 'Triaje Dinámico', icon: '🚑', path: '/triage' },
    { id: View.PREDICTION, label: 'Optimización IA', icon: '⏱️', path: '/prediction' },
  ];

  return (
    <aside className="w-64 h-screen bg-white text-slate-800 flex flex-col fixed left-0 top-0 z-50 border-r border-slate-100 shadow-sm">
      <div className="p-8">
        <h1 className="text-2xl font-black flex items-center gap-2 tracking-tighter">
          <span className="text-blue-600">Smart</span>Clinic
        </h1>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
          <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em]">Enterprise OS</p>
        </div>
      </div>

      <nav className="flex-1 px-4 mt-8">
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                className={({ isActive }) => `w-full flex items-center gap-3 px-6 py-4 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? 'sidebar-item-active text-blue-600 font-black'
                    : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-xl opacity-80">{item.icon}</span>
                <span className="font-extrabold text-[12px] tracking-tight uppercase">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-6">
        <div className="bg-slate-900 rounded-[2rem] p-6 text-white relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-1">Usuario Actual</p>
            <p className="text-sm font-extrabold truncate mb-4">{user?.fullName}</p>
            <button 
              onClick={onLogout}
              className="w-full text-[10px] font-black text-white hover:text-red-400 flex items-center justify-center gap-2 py-2.5 border border-white/10 rounded-xl hover:bg-white/5 transition-all uppercase tracking-widest"
            >
              Cerrar 🚪
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
