
import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: string;
  trendUp?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, trendUp }) => {
  return (
    <div className="glass-card p-5 rounded-2xl transition-all duration-300 hover:shadow-xl hover:shadow-slate-200/50 group border border-slate-100/50">
      <div className="flex justify-between items-center mb-4">
        <div className="w-12 h-12 flex items-center justify-center bg-slate-50 text-slate-600 rounded-2xl group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors duration-300 shadow-sm border border-slate-100">
          <span className="text-xl">{icon}</span>
        </div>
        {trend && (
          <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-tight ${trendUp ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
            {trendUp ? '↑' : '↓'} {trend}
          </div>
        )}
      </div>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 group-hover:text-slate-500 transition-colors">
          {title}
        </p>
        <p className="text-2xl font-extrabold text-slate-800 tracking-tight">
          {value}
        </p>
      </div>
    </div>
  );
};

export default StatCard;
