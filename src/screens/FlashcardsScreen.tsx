import React, { useState } from 'react';
import { X, RotateCw, Check, RefreshCw, Zap } from 'lucide-react';
import { Question, Track, UserId, UserStats } from '../types';
import { getNextMasteryStatus, getQuestionStatusForUser, triggerFeedback } from '../js/gameEngine';

interface FlashcardsScreenProps {
  track: Track;
  topicId?: string;
  activeUser: UserId;
  stats: UserStats;
  onExit: () => void;
  onFinishFlashcards: (updatedTrack: Track, xpEarned: number) => void;
}

export const FlashcardsScreen: React.FC<FlashcardsScreenProps> = ({
  track,
  topicId,
  activeUser,
  stats,
  onExit,
  onFinishFlashcards
}) => {
  const initialCards = topicId
    ? track.questions.filter((q) => q.topicId === topicId)
    : track.questions;

  const [cards, setCards] = useState<Question[]>(initialCards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  const currentCard = cards[index];

  if (!currentCard) {
    return (
      <div className="min-h-screen bg-[#0D1318] text-white flex flex-col items-center justify-center p-6">
        <p className="text-slate-400 mb-4">Nenhum flashcard disponível.</p>
        <button onClick={onExit} className="px-6 py-3 rounded-xl bg-[#9BE529] text-black font-bold">
          Voltar
        </button>
      </div>
    );
  }

  const progressPct = Math.round(((index + 1) / cards.length) * 100);

  const handleFlip = async () => {
    setFlipped((prev) => !prev);
    await triggerFeedback('tap', stats);
  };

  const handleRate = async (known: boolean) => {
    const currentStatus = getQuestionStatusForUser(currentCard, activeUser);
    const nextStatus = getNextMasteryStatus(currentStatus, known);

    if (known) {
      setXpEarned((prev) => prev + 5);
      await triggerFeedback('success', stats);
    } else {
      await triggerFeedback('tap', stats);
    }

    const updatedCards = cards.map((c) =>
      c.id === currentCard.id
        ? {
            ...c,
            status: nextStatus,
            userProgress: {
              ...(c.userProgress || {}),
              [activeUser]: {
                status: nextStatus,
                correctCount: (c.userProgress?.[activeUser]?.correctCount || 0) + (known ? 1 : 0)
              }
            }
          }
        : c
    );
    setCards(updatedCards);

    if (index + 1 < cards.length) {
      setFlipped(false);
      setIndex((prev) => prev + 1);
    } else {
      const mergedQuestions = track.questions.map((orig) => {
        const mod = updatedCards.find((c) => c.id === orig.id);
        return mod || orig;
      });
      onFinishFlashcards({ ...track, questions: mergedQuestions }, xpEarned + (known ? 5 : 0));
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full">
      {/* Barra Superior */}
      <header className="flex items-center gap-3 px-4 py-4">
        <button
          onClick={onExit}
          className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-1 h-3 bg-[#19232C] rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-400 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>{xpEarned} XP</span>
        </div>
      </header>

      {/* Cartão Interativo */}
      <main className="flex-1 px-5 py-4 flex flex-col items-center justify-center">
        <div className="text-xs text-slate-400 mb-3 font-medium">
          Cartão {index + 1} de {cards.length} • Toque para virar
        </div>

        <div
          onClick={handleFlip}
          className="w-full min-h-[300px] bg-[#19232C] border border-white/10 rounded-3xl p-6 flex flex-col justify-between cursor-pointer shadow-xl active:scale-[0.99] transition-all"
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                flipped
                  ? 'bg-[#9BE529]/15 text-[#9BE529]'
                  : 'bg-purple-400/15 text-purple-300'
              }`}
            >
              {flipped ? 'Resposta' : 'Conceito / Pergunta'}
            </span>
            <RotateCw className="w-4 h-4 text-slate-500" />
          </div>

          <div className="my-6 text-center space-y-3">
            {!flipped ? (
              <p className="text-lg font-bold text-white leading-relaxed">{currentCard.prompt}</p>
            ) : (
              <>
                <p className="text-lg font-extrabold text-[#9BE529] leading-snug">
                  {currentCard.correctAnswer}
                </p>
                {currentCard.explanation && (
                  <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-white/10">
                    {currentCard.explanation}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="text-center text-[11px] text-slate-500">
            {flipped ? 'Avalie seu domínio abaixo' : 'Toque no cartão para revelar'}
          </div>
        </div>
      </main>

      {/* Ações Inferiores */}
      <footer className="p-4 border-t border-white/5">
        {!flipped ? (
          <button
            onClick={handleFlip}
            className="w-full py-4 rounded-2xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-sm tracking-wide"
          >
            VIRAR CARTÃO
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleRate(false)}
              className="py-4 rounded-2xl bg-[#222F3B] hover:bg-[#2A3A49] text-amber-300 font-extrabold text-xs flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              PRECISO REVISAR
            </button>
            <button
              onClick={() => handleRate(true)}
              className="py-4 rounded-2xl bg-[#9BE529] hover:bg-[#8cd41f] text-[#0D1318] font-extrabold text-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              JÁ SEI! (+5 XP)
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
