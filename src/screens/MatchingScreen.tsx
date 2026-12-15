import React, { useMemo, useState } from 'react';
import { X, Link2, CheckCircle2, Zap } from 'lucide-react';
import { Track, UserStats } from '../types';
import { triggerFeedback } from '../js/gameEngine';

interface MatchingScreenProps {
  track: Track;
  stats: UserStats;
  onExit: () => void;
  onFinishMatching: (xpEarned: number) => void;
}

export const MatchingScreen: React.FC<MatchingScreenProps> = ({
  track,
  stats,
  onExit,
  onFinishMatching
}) => {
  const pairs = useMemo(() => {
    const seen = new Set<string>();
    return [...track.questions]
      .sort((a, b) => Number(a.type === 'open_ended') - Number(b.type === 'open_ended'))
      .filter((q) => {
        const key = q.correctAnswer.trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 5);
  }, [track]);
  const rightShuffled = useMemo(
    () => [...pairs].sort(() => Math.random() - 0.5),
    [pairs]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState(false);

  const handleRightClick = async (rightId: string) => {
    if (!selectedLeft || matchedIds.includes(rightId)) return;

    if (selectedLeft === rightId) {
      await triggerFeedback('success', stats);
      const nextMatched = [...matchedIds, rightId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);

      if (nextMatched.length === pairs.length) {
        setTimeout(() => onFinishMatching(25), 700);
      }
    } else {
      await triggerFeedback('error', stats);
      setWrongPair(true);
      setTimeout(() => {
        setWrongPair(false);
        setSelectedLeft(null);
      }, 500);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col justify-between p-4">
      <header className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="w-9 h-9 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#9BE529]">
          <Link2 className="w-4 h-4" />
          <span>
            Associação ({matchedIds.length}/{pairs.length})
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>25 XP</span>
        </div>
      </header>

      <div className="my-auto py-4 space-y-3">
        <p className="text-xs text-center text-slate-400">
          Toque em uma pergunta à esquerda e conecte com a resposta certa à direita
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-2.5">
            {pairs.map((item) => {
              const done = matchedIds.includes(item.id);
              const active = selectedLeft === item.id;
              return (
                <button
                  key={item.id}
                  disabled={done}
                  onClick={() => setSelectedLeft(item.id)}
                  className={`w-full min-h-[78px] p-3 rounded-2xl border text-left text-xs font-medium leading-snug transition ${
                    done
                      ? 'bg-[#9BE529]/10 border-[#9BE529]/40 text-slate-500 opacity-50'
                      : active
                      ? wrongPair
                        ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                        : 'bg-[#222F3B] border-[#9BE529] text-white'
                      : 'bg-[#19232C] border-white/10 text-slate-200'
                  }`}
                >
                  {item.prompt}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {rightShuffled.map((item) => {
              const done = matchedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  disabled={done}
                  onClick={() => handleRightClick(item.id)}
                  className={`w-full min-h-[78px] p-3 rounded-2xl border text-left text-xs font-bold leading-snug transition ${
                    done
                      ? 'bg-[#9BE529]/10 border-[#9BE529]/40 text-[#9BE529] opacity-60'
                      : 'bg-[#19232C] hover:bg-[#222F3B] border-white/10 text-sky-300'
                  }`}
                >
                  {done && <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />}
                  {item.correctAnswer}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-500">
        Complete os 5 pares para ganhar +25 XP bônus!
      </div>
    </div>
  );
};
