import React, { useState } from 'react';
import { ArrowLeft, Play, Layers, FileText } from 'lucide-react';
import { Track, UserId } from '../types';
import { computeTopicProgress, computeTrackStats } from '../js/gameEngine';
import { SummaryModal } from '../components/SummaryModal';

interface TrackDetailProps {
  track: Track;
  activeUser: UserId;
  onBack: () => void;
  onStartQuiz: (topicId?: string) => void;
  onStartFlashcards: (topicId?: string) => void;
  onUpdateTrack: (updated: Track) => void;
}

export const TrackDetail: React.FC<TrackDetailProps> = ({
  track,
  activeUser,
  onBack,
  onStartQuiz,
  onStartFlashcards,
  onUpdateTrack
}) => {
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);

  const stats = computeTrackStats(track, activeUser);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.masteryPercent / 100) * circumference;

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full">
      {/* Header da Trilha */}
      <header className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
        <button onClick={onBack} className="p-1.5 text-slate-300 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-base leading-snug line-clamp-2 flex-1">{track.title}</h1>
      </header>

      <div className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        {/* Anel Circular de Domínio */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke="#1F2B36"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke="#9BE529"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-[#9BE529]">{stats.masteryPercent}%</span>
              <span className="text-[10px] tracking-widest text-slate-400 font-semibold mt-0.5">
                DOMÍNIO
              </span>
            </div>
          </div>
        </div>

        {/* 4 Caixas de Status */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-[#19232C] rounded-xl py-3 px-1 text-center border border-white/5">
            <div className="text-base font-bold text-white">{stats.desconhecido}</div>
            <div className="text-[9px] font-bold text-slate-400 mt-0.5">DESCONHECIDO</div>
          </div>
          <div className="bg-[#19232C] rounded-xl py-3 px-1 text-center border border-white/5">
            <div className="text-base font-bold text-white">{stats.aprendido}</div>
            <div className="text-[9px] font-bold text-[#F5B82E] mt-0.5">APRENDIDO</div>
          </div>
          <div className="bg-[#19232C] rounded-xl py-3 px-1 text-center border border-white/5">
            <div className="text-base font-bold text-white">{stats.consolidado}</div>
            <div className="text-[9px] font-bold text-[#29B6F6] mt-0.5">CONSOLIDADO</div>
          </div>
          <div className="bg-[#19232C] rounded-xl py-3 px-1 text-center border border-white/5">
            <div className="text-base font-bold text-white">{stats.dominado}</div>
            <div className="text-[9px] font-bold text-[#9BE529] mt-0.5">DOMINADO</div>
          </div>
        </div>

        {/* Atalhos de Estudo: Resumo Inteligente & Flashcards */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setIsSummaryOpen(true)}
            className="bg-[#19232C] hover:bg-[#202C37] active:scale-[0.99] transition rounded-2xl p-3.5 border border-[#29B6F6]/30 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#29B6F6]/15 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#29B6F6]" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Resumo IA</div>
              <div className="text-[10px] text-slate-400">Revisão rápida</div>
            </div>
          </button>

          <button
            onClick={() => onStartFlashcards()}
            className="bg-[#19232C] hover:bg-[#202C37] active:scale-[0.99] transition rounded-2xl p-3.5 border border-purple-400/30 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-400/15 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Flashcards</div>
              <div className="text-[10px] text-slate-400">Virar cartas</div>
            </div>
          </button>
        </div>

        {/* Lista de Tópicos */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">Tópicos</h2>
          {track.topics.map((topic) => {
            const pct = computeTopicProgress(track, topic.id, activeUser);
            const qCount = track.questions.filter((q) => q.topicId === topic.id).length;
            return (
              <div
                key={topic.id}
                onClick={() => onStartQuiz(topic.id)}
                className="bg-[#19232C] hover:bg-[#202C37] transition rounded-2xl p-4 border border-white/5 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-sm text-white leading-snug">{topic.title}</div>
                  <span className="text-xs text-slate-400 shrink-0">{qCount} conceitos</span>
                </div>
                <div className="text-right text-[11px] font-bold text-[#9BE529] mt-2 mb-1">
                  {pct}%
                </div>
                <div className="w-full h-1.5 bg-[#0D1318] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#9BE529] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Botão JOGAR */}
      <div className="p-4 bg-[#0D1318] border-t border-white/5">
        <button
          onClick={() => onStartQuiz()}
          className="w-full py-4 rounded-2xl bg-[#9BE529] hover:bg-[#8cd41f] active:scale-[0.99] transition text-[#0D1318] font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(155,229,41,0.35)]"
        >
          <Play className="w-4 h-4 fill-[#0D1318]" />
          JOGAR QUIZ
        </button>
      </div>

      <SummaryModal
        isOpen={isSummaryOpen}
        track={track}
        onClose={() => setIsSummaryOpen(false)}
        onSummaryUpdated={onUpdateTrack}
      />
    </div>
  );
};
