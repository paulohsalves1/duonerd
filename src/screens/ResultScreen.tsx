import React, { useState } from 'react';
import { ArrowLeft, Share2, Zap, Target, Clock, Award, Check, Star } from 'lucide-react';
import { UserId } from '../types';

interface ResultScreenProps {
  trackTitle: string;
  userName: string;
  activeUser: UserId;
  xpEarned: number;
  starEarned: boolean;
  correctCount: number;
  totalAnswered: number;
  durationSec: number;
  onGoHome: () => void;
  onContinuePlaying: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  trackTitle,
  userName,
  activeUser,
  xpEarned,
  starEarned,
  correctCount,
  totalAnswered,
  durationSec,
  onGoHome,
  onContinuePlaying
}) => {
  const [copied, setCopied] = useState(false);

  const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
  const mins = Math.floor(durationSec / 60);
  const secs = String(durationSec % 60).padStart(2, '0');
  const isDuda = activeUser === 'duda';

  const headline = isDuda
    ? starEarned
      ? 'Parabéns, Duda! +1 Estrela ⭐'
      : 'Bom treino, Duda!'
    : accuracy >= 80
    ? 'Sessão incrível!'
    : accuracy >= 50
    ? 'Sessão sólida!'
    : 'Bom aquecimento!';

  const handleShareChallenge = async () => {
    const shareText = isDuda
      ? `⭐ Duda acabou de fazer ${accuracy}% na missão "${trackTitle}" no DuoNerd!`
      : `🏆 Desafio DuoNerd!\n${userName} acabou de fazer ${accuracy}% de precisão (+${xpEarned} XP) na trilha "${trackTitle}"!\nConsegue bater esse placar? 🔥`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Desafio DuoNerd',
          text: shareText,
          url: window.location.href
        });
        return;
      } catch {
        // Fallback para copiar
      }
    }

    await navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between px-4 py-5 max-w-lg mx-auto w-full">
      <div className="flex items-center justify-between">
        <button
          onClick={onGoHome}
          className="w-9 h-9 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          onClick={handleShareChallenge}
          className="w-9 h-9 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center my-auto space-y-5">
        <div className="w-36 h-36 rounded-full bg-[#0E4D64] flex items-center justify-center shadow-2xl">
          <div className="w-24 h-24 rounded-full bg-[#F5B82E] flex items-center justify-center border-4 border-[#FFE082]">
            {isDuda ? (
              <Star className="w-12 h-12 text-[#8D5B00] fill-[#8D5B00]" />
            ) : (
              <Award className="w-12 h-12 text-[#8D5B00]" />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#F5B82E]">{headline}</h1>
          <p className="text-xs text-slate-300">
            {isDuda
              ? starEarned
                ? 'Sua estrela já foi enviada para o seu quadro de recompensas!'
                : 'Acerte 60% ou mais na próxima rodada para ganhar uma estrela!'
              : 'A prática leva à perfeição e você está quase lá.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full pt-2">
          <div className="bg-[#19232C] border border-[#F5B82E]/50 rounded-2xl p-3">
            <div className="text-[9px] font-bold text-[#F5B82E] tracking-wider">
              {isDuda ? 'RECOMPENSA' : 'XP GANHO'}
            </div>
            <div className="flex items-center justify-center gap-1 mt-1.5 text-base font-extrabold">
              {isDuda ? (
                <>
                  <Star className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
                  <span>{starEarned ? '+1 ⭐' : '0 ⭐'}</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-[#F5B82E] fill-[#F5B82E]" />
                  <span>{xpEarned}</span>
                </>
              )}
            </div>
          </div>

          <div className="bg-[#19232C] border border-[#F5B82E]/50 rounded-2xl p-3">
            <div className="text-[9px] font-bold text-[#F5B82E] tracking-wider">PRECISÃO</div>
            <div className="flex items-center justify-center gap-1 mt-1.5 text-base font-extrabold">
              <Target className="w-4 h-4 text-[#F5B82E]" />
              <span>{accuracy}%</span>
            </div>
          </div>

          <div className="bg-[#19232C] border border-[#29B6F6]/50 rounded-2xl p-3">
            <div className="text-[9px] font-bold text-[#29B6F6] tracking-wider">TEMPO</div>
            <div className="flex items-center justify-center gap-1 mt-1.5 text-base font-extrabold">
              <Clock className="w-4 h-4 text-[#29B6F6]" />
              <span>
                {mins}:{secs}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleShareChallenge}
          className="w-full py-3.5 rounded-2xl bg-[#19232C] hover:bg-[#222F3B] border border-white/10 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#9BE529]" />
              <span className="text-[#9BE529]">Copiado! Cole no WhatsApp</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-[#29B6F6]" />
              <span>
                {isDuda
                  ? 'Compartilhar conquista da Duda'
                  : `Desafiar ${userName === 'Paulo' ? 'Isabela' : 'Paulo'} com este placar`}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-4">
        <button
          onClick={onGoHome}
          className="py-4 rounded-2xl bg-[#2A333B] hover:bg-[#354049] text-white font-extrabold text-xs tracking-wider"
        >
          INÍCIO
        </button>
        <button
          onClick={onContinuePlaying}
          className="py-4 rounded-2xl bg-[#9BE529] hover:bg-[#8cd41f] text-[#0D1318] font-extrabold text-xs tracking-wider"
        >
          CONTINUAR JOGANDO
        </button>
      </div>
    </div>
  );
};
