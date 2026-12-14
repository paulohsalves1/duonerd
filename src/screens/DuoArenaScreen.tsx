import React, { useEffect, useState } from 'react';
import { ArrowLeft, Trophy, Zap, Flame, Swords, Crown } from 'lucide-react';
import { Track, UserStats } from '../types';
import { loadUserStats } from '../js/storage';
import { calculateLevel, computeTrackStats } from '../js/gameEngine';

interface DuoArenaScreenProps {
  tracks: Track[];
  onBack: () => void;
  onDuelTrack: (track: Track) => void;
}

export const DuoArenaScreen: React.FC<DuoArenaScreenProps> = ({
  tracks,
  onBack,
  onDuelTrack
}) => {
  const [pauloStats, setPauloStats] = useState<UserStats | null>(null);
  const [isabelaStats, setIsabelaStats] = useState<UserStats | null>(null);

  useEffect(() => {
    Promise.all([loadUserStats('paulo'), loadUserStats('isabela')]).then(([p, i]) => {
      setPauloStats(p);
      setIsabelaStats(i);
    });
  }, []);

  const pauloXp = pauloStats?.xp ?? 0;
  const isabelaXp = isabelaStats?.xp ?? 0;
  const leader =
    pauloXp > isabelaXp ? 'Paulo' : isabelaXp > pauloXp ? 'Isabela' : 'Empate técnico';

  return (
    <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col">
      <header className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
        <button onClick={onBack} className="p-1.5 text-slate-300 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#F5B82E]" />
          <h1 className="font-bold text-lg">Placar da Dupla & Duelo</h1>
        </div>
      </header>

      <div className="p-4 space-y-6 overflow-y-auto">
        {/* Card de Liderança */}
        <div className="bg-gradient-to-br from-[#19232C] to-[#23313E] rounded-3xl p-5 border border-[#F5B82E]/30 text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5B82E]/15 text-[#F5B82E] text-[11px] font-bold">
            <Crown className="w-3.5 h-3.5" />
            {leader === 'Empate técnico' ? 'EMPATE NA LIDERANÇA' : `LÍDER ATUAL: ${leader.toUpperCase()}`}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3">
            {/* Paulo */}
            <div
              className={`rounded-2xl p-4 border ${
                pauloXp >= isabelaXp
                  ? 'bg-[#0D1318]/90 border-[#9BE529]'
                  : 'bg-[#0D1318]/60 border-white/10'
              }`}
            >
              <div className="font-extrabold text-base text-white">Paulo</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Nível {calculateLevel(pauloXp).level}
              </div>
              <div className="mt-3 flex items-center justify-center gap-1 text-sm font-bold text-[#F5B82E]">
                <Zap className="w-4 h-4 fill-[#F5B82E]" />
                <span>{pauloXp} XP</span>
              </div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xs text-orange-400 font-semibold">
                <Flame className="w-3.5 h-3.5 fill-orange-500" />
                <span>{pauloStats?.streak ?? 0} dias</span>
              </div>
            </div>

            {/* Isabela */}
            <div
              className={`rounded-2xl p-4 border ${
                isabelaXp >= pauloXp && isabelaXp > 0
                  ? 'bg-[#0D1318]/90 border-[#9BE529]'
                  : 'bg-[#0D1318]/60 border-white/10'
              }`}
            >
              <div className="font-extrabold text-base text-white">Isabela</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Nível {calculateLevel(isabelaXp).level}
              </div>
              <div className="mt-3 flex items-center justify-center gap-1 text-sm font-bold text-[#F5B82E]">
                <Zap className="w-4 h-4 fill-[#F5B82E]" />
                <span>{isabelaXp} XP</span>
              </div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xs text-orange-400 font-semibold">
                <Flame className="w-3.5 h-3.5 fill-orange-500" />
                <span>{isabelaStats?.streak ?? 0} dias</span>
              </div>
            </div>
          </div>
        </div>

        {/* Duelo por Trilha */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-[#9BE529]" /> Duelo por Trilha
          </h2>

          {tracks.length === 0 ? (
            <p className="text-xs text-slate-400 bg-[#19232C] p-4 rounded-2xl">
              Criem a primeira trilha na tela inicial para começar o duelo!
            </p>
          ) : (
            tracks.map((track) => {
              const pauloPct = computeTrackStats(track, 'paulo').masteryPercent;
              const isabelaPct = computeTrackStats(track, 'isabela').masteryPercent;

              return (
                <div
                  key={track.id}
                  className="bg-[#19232C] rounded-2xl p-4 border border-white/5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-white leading-snug">{track.title}</h3>
                    <button
                      onClick={() => onDuelTrack(track)}
                      className="px-3 py-1.5 rounded-xl bg-[#9BE529] text-[#0D1318] font-extrabold text-[11px] shrink-0"
                    >
                      DUELAR
                    </button>
                  </div>

                  {/* Barra Paulo */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-sky-400">Paulo</span>
                      <span>{pauloPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#0D1318] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 rounded-full transition-all"
                        style={{ width: `${pauloPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Barra Isabela */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-pink-400">Isabela</span>
                      <span>{isabelaPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#0D1318] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-pink-400 rounded-full transition-all"
                        style={{ width: `${isabelaPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
