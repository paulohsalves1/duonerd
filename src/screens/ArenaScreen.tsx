import React, { useEffect, useState } from 'react';
import { ArrowLeft, Swords, Trophy, Zap, Flame } from 'lucide-react';
import { Track, UserStats } from '../types';
import { computeTrackStats } from '../js/gameEngine';
import { loadUserStats } from '../js/storage';

interface ArenaScreenProps {
  tracks: Track[];
  onBack: () => void;
  onSelectTrack: (track: Track) => void;
}

export const ArenaScreen: React.FC<ArenaScreenProps> = ({ tracks, onBack, onSelectTrack }) => {
  const [pauloStats, setPauloStats] = useState<UserStats | null>(null);
  const [isabelaStats, setIsabelaStats] = useState<UserStats | null>(null);

  useEffect(() => {
    loadUserStats('paulo').then(setPauloStats);
    loadUserStats('isabela').then(setIsabelaStats);
  }, []);

  const pauloXp = pauloStats?.xp || 0;
  const isabelaXp = isabelaStats?.xp || 0;

  return (
    <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
        <button onClick={onBack} className="p-1.5 text-slate-300 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Swords className="w-5 h-5 text-[#9BE529]" />
          <h1 className="font-bold text-lg">Arena DuoNerd</h1>
        </div>
      </header>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        {/* Placar Geral */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#19232C] rounded-2xl p-4 border border-[#9BE529]/30 text-center space-y-1">
            <div className="text-xs font-bold text-[#9BE529] uppercase">Paulo</div>
            <div className="flex items-center justify-center gap-1 text-xl font-extrabold">
              <Zap className="w-5 h-5 text-[#F5B82E] fill-[#F5B82E]" />
              <span>{pauloXp} XP</span>
            </div>
            <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
              <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
              <span>{pauloStats?.streak || 0} dias</span>
            </div>
          </div>

          <div className="bg-[#19232C] rounded-2xl p-4 border border-[#29B6F6]/30 text-center space-y-1">
            <div className="text-xs font-bold text-[#29B6F6] uppercase">Isabela</div>
            <div className="flex items-center justify-center gap-1 text-xl font-extrabold">
              <Zap className="w-5 h-5 text-[#F5B82E] fill-[#F5B82E]" />
              <span>{isabelaXp} XP</span>
            </div>
            <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
              <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
              <span>{isabelaStats?.streak || 0} dias</span>
            </div>
          </div>
        </div>

        {/* Comparativo por Trilha */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#F5B82E]" /> Disputa por Trilha
          </h2>

          {tracks.map((track) => {
            const pStats = computeTrackStats(track, 'paulo');
            const iStats = computeTrackStats(track, 'isabela');

            return (
              <div
                key={track.id}
                onClick={() => onSelectTrack(track)}
                className="bg-[#19232C] hover:bg-[#202C37] transition rounded-2xl p-4 border border-white/5 cursor-pointer space-y-3"
              >
                <div className="font-semibold text-sm text-white line-clamp-1">{track.title}</div>

                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300 font-medium">Paulo</span>
                      <span className="text-[#9BE529] font-bold">{pStats.masteryPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0D1318] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#9BE529] rounded-full"
                        style={{ width: `${pStats.masteryPercent}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300 font-medium">Isabela</span>
                      <span className="text-[#29B6F6] font-bold">{iStats.masteryPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0D1318] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#29B6F6] rounded-full"
                        style={{ width: `${iStats.masteryPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
