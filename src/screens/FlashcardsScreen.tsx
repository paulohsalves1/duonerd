import React, { useRef, useState } from 'react';
import { X, RotateCw, Check, RefreshCw, Zap } from 'lucide-react';
import { Question, Track, UserId, UserStats } from '../types';
import {
  getNextMasteryStatus,
  getQuestionStatusForUser,
  triggerFeedback
} from '../js/gameEngine';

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
  const deck = topicId
    ? track.questions.filter((q) => q.topicId === topicId)
    : track.questions;

  const [cards, setCards] = useState<Question[]>(deck);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  const busy = useRef(false);

  const current = cards[index];
  if (!current) {
    return null;
  }

  const handleRate = async (known: boolean) => {
    if (busy.current) return;
    busy.current = true;
    await triggerFeedback(known ? 'success' : 'tap', stats);
    if (known) setXpEarned((p) => p + 5);

    const curStatus = getQuestionStatusForUser(current, activeUser);
    const nextStatus = getNextMasteryStatus(curStatus, known);
    const prevCount = current.userProgress?.[activeUser]?.correctCount || 0;

    const updatedCards = cards.map((q) =>
      q.id === current.id
        ? {
            ...q,
            status: nextStatus,
            lastReviewedAt: { ...(q.lastReviewedAt || {}), [activeUser]: Date.now() },
            userProgress: {
              ...(q.userProgress || {}),
              [activeUser]: {
                status: nextStatus,
                correctCount: known ? prevCount + 1 : prevCount
              }
            }
          }
        : q
    );
    setCards(updatedCards);

    if (index + 1 < updatedCards.length) {
      setFlipped(false);
      setIndex((i) => i + 1);
      busy.current = false;
    } else {
      const mergedQuestions = track.questions.map(
        (orig) => updatedCards.find((u) => u.id === orig.id) || orig
      );
      onFinishFlashcards({ ...track, questions: mergedQuestions }, xpEarned + (known ? 5 : 0));
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full p-4">
      <header className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="w-9 h-9 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="text-xs font-bold text-slate-400">
          Cartão {index + 1} de {cards.length}
        </span>

        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>{xpEarned} XP</span>
        </div>
      </header>

      {/* Carta 3D */}
      <div className="my-auto py-6">
        <div
          key={current.id}
          onClick={() => setFlipped((f) => !f)}
          className="perspective-1000 w-full min-h-[300px] cursor-pointer"
        >
          <div
            className={`relative w-full min-h-[300px] transition-transform duration-500 transform-style-3d ${
              flipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* Frente */}
            <div className="absolute inset-0 backface-hidden bg-[#19232C] border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                Pergunta / Conceito
              </span>
              <p className="text-lg font-bold text-center text-white leading-relaxed">
                {current.prompt}
              </p>
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Toque para virar</span>
              </div>
            </div>

            {/* Verso */}
            <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#18261E] border border-[#9BE529]/40 rounded-3xl p-6 flex flex-col justify-between shadow-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BE529]">
                Resposta
              </span>
              <div className="text-center space-y-3">
                <p className="text-xl font-extrabold text-[#9BE529]">{current.correctAnswer}</p>
                {current.explanation && (
                  <p className="text-xs text-slate-300 leading-relaxed">{current.explanation}</p>
                )}
              </div>
              <div className="text-center text-[11px] text-slate-400">Avalie seu domínio abaixo</div>
            </div>
          </div>
        </div>
      </div>

      <footer className="grid grid-cols-2 gap-3">
        <button
          onClick={() => handleRate(false)}
          className="py-4 rounded-2xl bg-[#2A1D21] border border-rose-500/30 text-rose-300 font-extrabold text-xs flex items-center justify-center gap-1.5"
        >
          <RefreshCw className="w-4 h-4" />
          PRECISO REVISAR
        </button>
        <button
          onClick={() => handleRate(true)}
          className="py-4 rounded-2xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          JÁ SEI! (+5 XP)
        </button>
      </footer>
    </div>
  );
};
