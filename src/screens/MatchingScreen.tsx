import React, { useMemo, useState } from 'react';
import { X, Zap, CheckCircle2 } from 'lucide-react';
import { Track, UserStats } from '../types';
import { triggerFeedback } from '../js/gameEngine';

interface MatchingScreenProps {
  track: Track;
  stats: UserStats;
  onExit: () => void;
  onCompleteMatching: (xpEarned: number) => void;
}

export const MatchingScreen: React.FC<MatchingScreenProps> = ({
  track,
  stats,
  onExit,
  onCompleteMatching
}) => {
  const pairs = useMemo(() => {
    const slice = track.questions.slice(0, 5);
    return slice.map((q) => ({
      id: q.id,
      left: q.prompt.length > 75 ? `${q.prompt.slice(0, 72)}...` : q.prompt,
      right: q.correctAnswer.length > 60 ? `${q.correctAnswer.slice(0, 57)}...` : q.correctAnswer
    }));
  }, [track]);

  const shuffledRight = useMemo(() => {
    const arr = [...pairs];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [pairs]);

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState(false);

  const handleSelectLeft = async (id: string) => {
    if (matchedIds.includes(id)) return;
    setSelectedLeft(id);
    if (selectedRight) {
      await evaluatePair(id, selectedRight);
    }
  };

  const handleSelectRight = async (id: string) => {
    if (matchedIds.includes(id)) return;
    setSelectedRight(id);
    if (selectedLeft) {
      await evaluatePair(selectedLeft, id);
    }
  };

  const evaluatePair = async (leftId: string, rightId: string) => {
    if (leftId === rightId) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);
      await triggerFeedback('success', stats);

      if (nextMatched.length === pairs.length) {
        setTimeout(() => onCompleteMatching(pairs.length * 8), 600);
      }
    } else {
      setWrongFlash(true);
      await triggerFeedback('error', stats);
      setTimeout(() => {
        setWrongFlash(false);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 450);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full">
      <header className="flex items-center justify-between px-4 py-4 border-b border-white/5">
        <button
          onClick={onExit}
          className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>

        <h1 className="font-bold text-sm">Modo Associação</h1>

        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>{matchedIds.length * 8} XP</span>
        </div>
      </header>

      <main className="flex-1 px-4 py-5 flex flex-col justify-center space-y-4">
        <p className="text-xs text-center text-slate-400">
          Toque em um conceito à esquerda e conecte com a resposta certa à direita ({matchedIds.length}/{pairs.length})
        </p>

        <div className="grid grid-cols-2 gap-3">
          {/* Coluna Esquerda */}
          <div className="space-y-2.5">
            {pairs.map((item) => {
              const matched = matchedIds.includes(item.id);
              const selected = selectedLeft === item.id;
              return (
                <button
                  key={`L_${item.id}`}
                  disabled={matched}
                  onClick={() => handleSelectLeft(item.id)}
                  className={`w-full min-h-[84px] p-3 rounded-2xl border text-left text-xs font-medium leading-snug transition ${
                    matched
                      ? 'bg-[#9BE529]/10 border-[#9BE529]/30 text-slate-500 opacity-50'
                      : selected
                      ? wrongFlash
                        ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                        : 'bg-[#222F3B] border-[#9BE529] text-white'
                      : 'bg-[#19232C] border-white/10 text-slate-200'
                  }`}
                >
                  {matched && <CheckCircle2 className="w-3.5 h-3.5 text-[#9BE529] inline mr-1" />}
                  {item.left}
                </button>
              );
            })}
          </div>

          {/* Coluna Direita */}
          <div className="space-y-2.5">
            {shuffledRight.map((item) => {
              const matched = matchedIds.includes(item.id);
              const selected = selectedRight === item.id;
              return (
                <button
                  key={`R_${item.id}`}
                  disabled={matched}
                  onClick={() => handleSelectRight(item.id)}
                  className={`w-full min-h-[84px] p-3 rounded-2xl border text-left text-xs font-semibold leading-snug transition ${
                    matched
                      ? 'bg-[#9BE529]/10 border-[#9BE529]/30 text-slate-500 opacity-50'
                      : selected
                      ? wrongFlash
                        ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                        : 'bg-[#222F3B] border-[#29B6F6] text-white'
                      : 'bg-[#19232C] border-white/10 text-sky-200'
                  }`}
                >
                  {item.right}
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
