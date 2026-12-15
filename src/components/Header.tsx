import React from 'react';
import { Zap, Flame, Settings, Trophy, Star } from 'lucide-react';
import { UserId, UserStats } from '../types';
import { calculateLevel } from '../js/gameEngine';
import { OwlLogo } from './OwlLogo';

interface HeaderProps {
  stats: UserStats;
  activeUser: UserId;
  onOpenSettings: () => void;
  onOpenArena: () => void;
  onSwitchUser: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  activeUser,
  onOpenSettings,
  onOpenArena,
  onSwitchUser
}) => {
  const { level, currentLevelXp, nextLevelXp } = calculateLevel(stats.xp);
  const isDuda = activeUser === 'duda';

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0D1318]/95 backdrop-blur sticky top-0 z-20">
      <button
        onClick={onSwitchUser}
        className="flex items-center gap-2.5 hover:opacity-85 transition"
        title="Alternar perfil (Paulo / Isabela / Duda)"
      >
        <OwlLogo className="w-9 h-9 rounded-xl shrink-0" />
        <div className="text-left">
          <span className="font-bold text-sm block leading-none">
            {isDuda ? 'Duda ⭐' : `Nv. ${level}`}
          </span>
          <span className="text-[11px] text-[#9BE529] font-medium">{stats.name}</span>
        </div>
      </button>

      {isDuda ? (
        <div className="flex items-center gap-1.5 text-sm font-extrabold bg-[#F5B82E]/15 border border-[#F5B82E]/40 px-3 py-1 rounded-full">
          <Star className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
          <span className="text-[#F5B82E]">{stats.stars || 0} Estrelas</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Zap className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
          <span className="text-slate-200">
            {currentLevelXp}/{nextLevelXp} XP
          </span>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1 text-sm font-semibold">
          <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
          <span>{stats.streak}</span>
        </div>

        {!isDuda && (
          <button
            onClick={onOpenArena}
            className="p-1.5 text-[#F5B82E] hover:opacity-80 transition"
            title="Arena Paulo vs Isabela"
          >
            <Trophy className="w-5 h-5" />
          </button>
        )}

        <button
          onClick={onOpenSettings}
          className="p-1.5 text-slate-400 hover:text-white transition"
          aria-label="Configurações"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
