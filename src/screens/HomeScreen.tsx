import React from 'react';
import { Plus, ChevronDown, BookOpen, Trash2, Swords, Brain, Sparkles, Star } from 'lucide-react';
import { Track, UserId } from '../types';
import { computeTrackStats, getDueReviewItems, getUserDisplayName } from '../js/gameEngine';

interface HomeScreenProps {
  tracks: Track[];
  activeUser: UserId;
  starsCount?: number;
  onSelectTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onOpenNewTrack: () => void;
  onOpenArena: () => void;
  onStartDailyReview: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  tracks,
  activeUser,
  starsCount = 0,
  onSelectTrack,
  onDeleteTrack,
  onOpenNewTrack,
  onOpenArena,
  onStartDailyReview
}) => {
  const isDuda = activeUser === 'duda';
  const visibleTracks = tracks.filter((t) =>
    isDuda ? Boolean(t.isKidsTrack) : !t.isKidsTrack
  );
  const dueItems = getDueReviewItems(tracks, activeUser);

  if (visibleTracks.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-end pb-14 px-6 text-center max-w-lg mx-auto w-full">
        <div className="mb-8 space-y-2">
          <h1 className="text-2xl font-bold leading-tight text-white">
            {isDuda ? (
              <>
                Vamos ganhar estrelas
                <br />
                estudando, Duda? ⭐
              </>
            ) : (
              <>
                Crie sua primeira
                <br />
                trilha de aprendizado
              </>
            )}
          </h1>
          <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
            {isDuda
              ? 'Peça para o papai ou a mamãe tirar foto da tarefa ou colar a matéria para criar seu jogo!'
              : 'Envie qualquer documento, foto, áudio ou link e a gente transforma em um jogo de aprendizado interativo'}
          </p>
        </div>

        <ChevronDown className="w-5 h-5 text-[#9BE529] mb-4 animate-bounce" />

        <button
          onClick={onOpenNewTrack}
          aria-label="Criar nova trilha"
          className="w-16 h-16 rounded-full bg-[#9BE529] hover:bg-[#8cd41f] active:scale-95 transition flex items-center justify-center shadow-[0_0_28px_rgba(155,229,41,0.45)]"
        >
          <Plus className="w-8 h-8 text-[#0D1318] stroke-[2.5]" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 px-4 pt-3 pb-24 max-w-lg mx-auto w-full space-y-4">
      {isDuda ? (
        <div className="bg-gradient-to-r from-[#262112] to-[#19232C] border border-[#F5B82E]/40 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5B82E]/20 flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 text-[#F5B82E] fill-[#F5B82E]" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#F5B82E]">
                Quadro de Estrelas da Duda
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Acerte 60% ou mais na lição para ganhar +1 ⭐
              </div>
            </div>
          </div>
          <div className="text-lg font-extrabold text-[#F5B82E]">{starsCount} ⭐</div>
        </div>
      ) : (
        <div
          onClick={onOpenArena}
          className="bg-gradient-to-r from-[#19232C] to-[#1E2D24] border border-[#9BE529]/25 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:border-[#9BE529]/50 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#9BE529]/15 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-[#9BE529]" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Arena DuoNerd • Paulo vs Isabela</div>
              <div className="text-[11px] text-slate-400">
                Veja quem está liderando o domínio em cada trilha
              </div>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#9BE529]">Abrir →</span>
        </div>
      )}

      {dueItems.length > 0 && (
        <div
          onClick={onStartDailyReview}
          className="bg-gradient-to-r from-[#162533] to-[#19232C] border border-[#29B6F6]/35 rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:border-[#29B6F6]/60 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#29B6F6]/15 flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5 text-[#29B6F6]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-white">Revisão Diária (SRS)</span>
                <Sparkles className="w-3.5 h-3.5 text-[#29B6F6]" />
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {dueItems.length} {dueItems.length === 1 ? 'conceito pronto' : 'conceitos prontos'} para reforçar sua memória
              </div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#29B6F6] text-[#0D1318] font-extrabold text-[11px] shrink-0">
            REVISAR
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
          {isDuda ? `Missões da Duda (${visibleTracks.length})` : `Trilhas da Dupla (${visibleTracks.length})`}
        </h2>
      </div>

      <div className="space-y-3">
        {visibleTracks.map((track) => {
          const stats = computeTrackStats(track, activeUser);
          return (
            <div
              key={track.id}
              onClick={() => onSelectTrack(track)}
              className="bg-[#19232C] hover:bg-[#202C37] transition rounded-2xl p-4 border border-white/5 cursor-pointer relative group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0D1318] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5 text-[#9BE529]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-white line-clamp-1">{track.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {track.topics.length} tópicos • {stats.total} conceitos • por {track.createdBy}
                    </p>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm('Excluir esta trilha?')) {
                      onDeleteTrack(track.id);
                    }
                  }}
                  className="text-slate-500 hover:text-rose-400 p-1 transition"
                  title="Excluir trilha"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400">
                    Domínio ({getUserDisplayName(activeUser)})
                  </span>
                  <span className="text-[#9BE529] font-bold">{stats.masteryPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#0D1318] rounded-full overflow-hidden">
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

      <button
        onClick={onOpenNewTrack}
        aria-label="Nova trilha"
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[#9BE529] hover:bg-[#8cd41f] active:scale-95 transition flex items-center justify-center shadow-[0_0_24px_rgba(155,229,41,0.4)] z-20"
      >
        <Plus className="w-7 h-7 text-[#0D1318] stroke-[2.5]" />
      </button>
    </div>
  );
};
