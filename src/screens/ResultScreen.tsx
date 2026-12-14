import React from 'react';
import { Award, Zap, Target, Clock, ArrowLeft } from 'lucide-react';

interface ResultScreenProps {
  xpEarned: number;
  correctCount: number;
  totalAnswered: number;
  durationSec: number;
  onGoHome: () => void;
  onContinuePlaying: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  xpEarned,
  correctCount,
  totalAnswered,
  durationSec,
  onGoHome,
  onContinuePlaying
}) => {
  const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
  const mins = Math.floor(durationSec / 60);
  const secs = String(durationSec % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full p-5">
      <div>
        <button
          onClick={onGoHome}
          className="w-9 h-9 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center space-y-6">
        {/* Medalha Dourada */}
        <div className="w-36 h-36 rounded-full bg-sky-900/40 flex items-center justify-center border border-sky-500/20 shadow-[0_0_40px_rgba(245,184,46,0.2)]">
          <div className="w-24 h-24 rounded-full bg-[#F5B82E] flex items-center justify-center shadow-inner">
            <Award className="w-14 h-14 text-amber-900" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#F5B82E]">
            {accuracy >= 80 ? 'Sessão brilhante!' : 'Sessão sólida!'}
          </h1>
          <p className="text-xs text-slate-400">
            A prática leva à perfeição e vocês estão evoluindo rápido.
          </p>
        </div>

        {/* 3 Cards de Métricas (estilo Lectra) */}
        <div className="grid grid-cols-3 gap-3 w-full">
          <div className="rounded-2xl border-2 border-[#F5B82E] bg-[#19232C] overflow-hidden">
            <div className="bg-[#F5B82E] text-[#0D1318] text-[10px] font-extrabold py-1">
              XP GANHO
            </div>
            <div className="py-3 flex items-center justify-center gap-1 font-extrabold text-base">
              <Zap className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
              <span>{xpEarned}</span>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#F5B82E] bg-[#19232C] overflow-hidden">
            <div className="bg-[#F5B82E] text-[#0D1318] text-[10px] font-extrabold py-1">
              PRECISÃO
            </div>
            <div className="py-3 flex items-center justify-center gap-1 font-extrabold text-base">
              <Target className="w-4 h-4 text-rose-400" />
              <span>{accuracy}%</span>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#29B6F6] bg-[#19232C] overflow-hidden">
            <div className="bg-[#29B6F6] text-[#0D1318] text-[10px] font-extrabold py-1">
              TEMPO
            </div>
            <div className="py-3 flex items-center justify-center gap-1 font-extrabold text-base">
              <Clock className="w-4 h-4 text-[#29B6F6]" />
              <span>
                {mins}:{secs}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Botões Inferiores */}
      <div className="grid grid-cols-2 gap-3 pt-4">
        <button
          onClick={onGoHome}
          className="py-4 rounded-2xl bg-[#2A333B] hover:bg-[#343F49] text-white font-extrabold text-xs tracking-wide"
        >
          INÍCIO
        </button>
        <button
          onClick={onContinuePlaying}
          className="py-4 rounded-2xl bg-[#9BE529] hover:bg-[#8cd41f] text-[#0D1318] font-extrabold text-xs tracking-wide"
        >
          CONTINUAR JOGANDO
        </button>
      </div>
    </div>
  );
};
