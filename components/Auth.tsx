
import React, { useState } from 'react';
import { AuthView, User } from '../types';
import { getUsers, saveUser } from '../db';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [view, setView] = useState<AuthView>(AuthView.LOGIN);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    role: 'Médico Administrador'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleAction = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (view === AuthView.LOGIN) {
      const users = getUsers();
      const user = users.find(u => u.username === formData.username && u.password === formData.password);
      if (user) {
        onLogin(user);
      } else {
        setError('Usuario o contraseña incorrectos.');
      }
    } else {
      if (!formData.username || !formData.password || !formData.fullName) {
        setError('Por favor complete todos los campos.');
        return;
      }
      const users = getUsers();
      if (users.find(u => u.username === formData.username)) {
        setError('El nombre de usuario ya existe.');
        return;
      }
      saveUser(formData);
      setSuccess('Cuenta creada exitosamente. Inicie sesión.');
      setView(AuthView.LOGIN);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="max-w-md w-full glass-card p-8 rounded-3xl shadow-2xl animate-fade-in bg-white/10 text-white">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-2">
            <span className="text-blue-400">Smart</span>Clinic
          </h1>
          <p className="text-slate-400 text-sm italic uppercase tracking-widest">Ecosistema de IA Médica</p>
        </div>

        <form onSubmit={handleAction} className="space-y-4">
          {view === AuthView.REGISTER && (
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Nombre Completo</label>
              <input 
                type="text" 
                value={formData.fullName}
                onChange={e => setFormData({...formData, fullName: e.target.value})}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="Dr. García"
              />
            </div>
          )}
          
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Usuario</label>
            <input 
              type="text" 
              value={formData.username}
              onChange={e => setFormData({...formData, username: e.target.value})}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="usuario123"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Contraseña</label>
            <input 
              type="password" 
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-red-400 text-xs font-bold text-center animate-pulse">{error}</p>}
          {success && <p className="text-green-400 text-xs font-bold text-center">{success}</p>}

          <button 
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-600/20 transition-all transform hover:-translate-y-0.5"
          >
            {view === AuthView.LOGIN ? 'Iniciar Sesión' : 'Crear Cuenta'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <p className="text-slate-400 text-sm">
            {view === AuthView.LOGIN ? '¿No tienes una cuenta?' : '¿Ya tienes una cuenta?'}
            <button 
              onClick={() => { setView(view === AuthView.LOGIN ? AuthView.REGISTER : AuthView.LOGIN); setError(''); setSuccess(''); }}
              className="ml-2 text-blue-400 font-bold hover:underline"
            >
              {view === AuthView.LOGIN ? 'Regístrate aquí' : 'Ingresa ahora'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
