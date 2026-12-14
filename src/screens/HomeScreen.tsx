import React from 'react';
import { Plus, BookOpen, Trash2, ChevronRight, Trophy } from 'lucide-react';
import { Track, UserId } from '../types';
import { computeTrackStats } from '../js/gameEngine';

interface HomeScreenProps {
  tracks: Track[];
  activeUser: UserId;
  onSelectTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onOpenNewTrack: () => void;
  onOpenArena: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  tracks,
  activeUser,
  onSelectTrack,
  onDeleteTrack,
  onOpenNewTrack,
  onOpenArena
}) => {
  if (tracks.length === 0) {
    return (
      <main className="flex-1 flex flex-col items-center justify-end pb-12 px-6 text-center max-w-lg mx-auto w-full">
        <div className="max-w-xs space-y-2 mb-6">
          <h1 className="text-2xl font-bold tracking-tight leading-snug">
            Crie sua primeira trilha de aprendizado
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Envie qualquer documento, foto ou texto e a IA transforma em flashcards, resumo e quiz interativo
          </p>
        </div>

        <div className="text-[#9BE529] animate-bounce mb-3 text-xs">▼</div>

        <button
          onClick={onOpenNewTrack}
          className="w-14 h-14 rounded-full bg-[#9BE529] hover:bg-[#8cd41f] active:scale-95 text-[#0D1318] flex items-center justify-center shadow-[0_0_25px_rgba(155,229,41,0.45)] transition-all"
          aria-label="Criar nova trilha"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 py-5 pb-24 max-w-lg mx-auto w-full space-y-4">
      {/* Banner Rápido da Arena DuoNerd */}
      <button
        onClick={onOpenArena}
        className="w-full bg-gradient-to-r from-[#19232C] to-[#202E3A] hover:from-[#1E2A35] hover:to-[#263745] transition rounded-2xl p-3.5 border border-[#F5B82E]/25 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/15 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-[#F5B82E]" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">Placar da Dupla & Duelo</div>
            <div className="text-[11px] text-slate-400">
              Compare o progresso de Paulo vs Isabela nas trilhas
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#F5B82E]" />
      </button>

      <div className="flex items-center justify-between pt-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Trilhas da Dupla ({tracks.length})
        </h2>
      </div>

      <div className="space-y-3">
        {tracks.map((track) => {
          const stats = computeTrackStats(track, activeUser);
          return (
            <div
              key={track.id}
              onClick={() => onSelectTrack(track)}
              className="bg-[#19232C] hover:bg-[#202C37] active:scale-[0.99] transition rounded-2xl p-4 border border-white/5 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#9BE529]/15 flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-5 h-5 text-[#9BE529]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white leading-snug">{track.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {track.topics.length} tópicos • {track.questions.length} conceitos • por{' '}
                      <span className="text-slate-300">{track.createdBy}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTrack(track.id);
                    }}
                    className="p-2 text-slate-500 hover:text-rose-400 transition"
                    title="Excluir trilha"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-5 h-5 text-slate-500" />
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-semibold mb-1.5">
                  <span className="text-slate-400">Seu Domínio</span>
                  <span className="text-[#9BE529]">{stats.masteryPercent}%</span>
                </div>
                <div className="w-full h-2 bg-[#0D1318] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#9BE529] rounded-full transition-all duration-500"
                    style={{ width: `${stats.masteryPercent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Botão Flutuante "+" */}
      <button
        onClick={onOpenNewTrack}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[#9BE529] hover:bg-[#8cd41f] active:scale-95 text-[#0D1318] flex items-center justify-center shadow-[0_0_25px_rgba(155,229,41,0.45)] transition-all z-30"
        aria-label="Criar nova trilha"
      >
        <Plus className="w-7 h-7 stroke-[2.5]" />
      </button>
    </main>
  );
};
