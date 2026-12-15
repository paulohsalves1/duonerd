import React from 'react';
import { User, Zap, Flame, Settings } from 'lucide-react';
import { UserStats } from '../types';
import { calculateLevel } from '../js/gameEngine';

interface HeaderProps {
  stats: UserStats;
  onOpenSettings: () => void;
  onSwitchUser: () => void;
}

export const Header: React.FC<HeaderProps> = ({ stats, onOpenSettings, onSwitchUser }) => {
  const { level, currentLevelXp, nextLevelXp } = calculateLevel(stats.xp);

  return (
    <header className="flex items-center justify-between px-4 py-3.5 border-b border-white/5 bg-[#0D1318]/95 backdrop-blur sticky top-0 z-20">
      <button
        onClick={onSwitchUser}
        className="flex items-center gap-2 hover:opacity-80 transition"
        title="Alternar perfil (Paulo / Isabela)"
      >
        <div className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center border border-white/10">
          <User className="w-4 h-4 text-[#9BE529]" />
        </div>
        <div className="text-left">
          <span className="font-semibold text-sm block leading-none">Nv. {level}</span>
          <span className="text-[10px] text-slate-400">{stats.name}</span>
        </div>
      </button>

      <div className="flex items-center gap-1.5 text-sm font-semibold">
        <Zap className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
        <span className="text-slate-200">
          {currentLevelXp}/{nextLevelXp} XP
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-sm font-semibold">
        <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
        <span>{stats.streak}</span>
      </div>

      <button
        onClick={onOpenSettings}
        className="p-1.5 text-slate-400 hover:text-white transition"
        aria-label="Configurações"
      >
        <Settings className="w-5 h-5" />
      </button>
    </header>
  );
};
