import React, { useState } from 'react';
import { X, Zap, CheckCircle2, XCircle, Sparkles, Brain } from 'lucide-react';
import { Track, UserId, UserStats } from '../types';
import {
  getNextMasteryStatus,
  getQuestionStatusForUser,
  ReviewItem,
  triggerFeedback,
  isAnswerCorrect
} from '../js/gameEngine';
import { evaluateOpenAnswer } from '../js/gemini';

interface DailyReviewScreenProps {
  items: ReviewItem[];
  tracks: Track[];
  activeUser: UserId;
  stats: UserStats;
  onExit: () => void;
  onCompleteReview: (updatedTracks: Track[], xpEarned: number) => void;
}

export const DailyReviewScreen: React.FC<DailyReviewScreenProps> = ({
  items,
  tracks,
  activeUser,
  stats,
  onExit,
  onCompleteReview
}) => {
  const sessionItems = items.slice(0, 10);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
  } | null>(null);

  const [xpEarned, setXpEarned] = useState(0);
  const [localTracks, setLocalTracks] = useState<Track[]>(tracks);

  const currentItem = sessionItems[currentIndex];
  if (!currentItem) {
    return null;
  }

  const currentQuestion = currentItem.question;
  const progressPercent = (currentIndex / sessionItems.length) * 100;

  const handleVerify = async () => {
    if (feedback || isChecking) return;

    let isCorrect = false;
    let feedbackMessage = '';

    if (currentQuestion.type === 'multiple_choice') {
      if (!selectedOption) return;
      isCorrect =
        selectedOption.trim().toLowerCase() === currentQuestion.correctAnswer.trim().toLowerCase();
      feedbackMessage = isCorrect
        ? 'Memória reforçada!'
        : `Resposta correta: ${currentQuestion.correctAnswer}`;
    } else if (currentQuestion.type === 'fill_blank') {
      if (!textAnswer.trim()) return;
      isCorrect = isAnswerCorrect(textAnswer, currentQuestion.correctAnswer);
      feedbackMessage = isCorrect
        ? 'Exato!'
        : `Resposta esperada: ${currentQuestion.correctAnswer}`;
    } else {
      if (!textAnswer.trim()) return;
      setIsChecking(true);
      const aiEval = await evaluateOpenAnswer(
        currentQuestion.prompt,
        currentQuestion.correctAnswer,
        textAnswer
      );
      setIsChecking(false);
      isCorrect = aiEval.isCorrect;
      feedbackMessage = aiEval.feedback;
      if (aiEval.unavailable) {
        setFeedback({ isCorrect: false, message: aiEval.feedback, explanation: currentQuestion.explanation });
        return;
      }
    }

    await triggerFeedback(isCorrect ? 'success' : 'error', stats);

    if (isCorrect) {
      setXpEarned((prev) => prev + 12);
    }

    const currentStatus = getQuestionStatusForUser(currentQuestion, activeUser);
    const nextStatus = getNextMasteryStatus(currentStatus, isCorrect);
    const prevCount = currentQuestion.userProgress?.[activeUser]?.correctCount || 0;

    setLocalTracks((prev) =>
      prev.map((tr) => {
        if (tr.id !== currentItem.trackId) return tr;
        return {
          ...tr,
          questions: tr.questions.map((q) =>
            q.id === currentQuestion.id
              ? {
                  ...q,
                  status: nextStatus,
                  lastReviewedAt: {
                    ...(q.lastReviewedAt || {}),
                    [activeUser]: Date.now()
                  },
                  userProgress: {
                    ...(q.userProgress || {}),
                    [activeUser]: {
                      status: nextStatus,
                      correctCount: isCorrect ? prevCount + 1 : prevCount
                    }
                  }
                }
              : q
          )
        };
      })
    );

    setFeedback({
      isCorrect,
      message: feedbackMessage,
      explanation: currentQuestion.explanation
    });
  };

  const handleNext = () => {
    setFeedback(null);
    setSelectedOption(null);
    setTextAnswer('');

    if (currentIndex + 1 < sessionItems.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onCompleteReview(localTracks, xpEarned);
    }
  };

  const canVerify =
    currentQuestion.type === 'multiple_choice'
      ? Boolean(selectedOption)
      : Boolean(textAnswer.trim());

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full">
      <header className="flex items-center gap-3 px-4 py-4">
        <button
          onClick={onExit}
          className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-1 h-2.5 bg-[#19232C] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#29B6F6] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>{xpEarned} XP</span>
        </div>
      </header>

      <main className="flex-1 px-5 py-3 flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#29B6F6] bg-[#29B6F6]/10 px-2.5 py-1 rounded-full mb-3">
            <Brain className="w-3 h-3" />
            <span>Revisão SRS • {currentItem.trackTitle}</span>
          </div>

          <h2 className="text-lg font-bold text-white leading-relaxed mb-6">
            {currentQuestion.prompt}
          </h2>

          {currentQuestion.type === 'multiple_choice' ? (
            <div className="space-y-3">
              {(currentQuestion.options || []).map((option, idx) => {
                const isSelected = selectedOption === option;
                let borderStyle = 'border-white/10 bg-[#19232C]';
                if (feedback) {
                  if (option === currentQuestion.correctAnswer) {
                    borderStyle = 'border-[#9BE529] bg-[#9BE529]/15 text-[#9BE529]';
                  } else if (isSelected && !feedback.isCorrect) {
                    borderStyle = 'border-rose-500 bg-rose-500/15 text-rose-300';
                  }
                } else if (isSelected) {
                  borderStyle = 'border-[#29B6F6] bg-[#222F3B]';
                }

                return (
                  <button
                    key={idx}
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(option)}
                    className={`w-full p-4 rounded-2xl border text-left font-medium text-sm transition ${borderStyle}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          ) : (
            <textarea
              rows={3}
              inputMode="text"
              disabled={Boolean(feedback)}
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              placeholder="Digite sua resposta..."
              className="w-full bg-[#19232C] border border-white/15 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#29B6F6]"
            />
          )}
        </div>
      </main>

      <footer className="p-4">
        {feedback ? (
          <div
            className={`rounded-2xl p-4 space-y-3 border ${
              feedback.isCorrect
                ? 'bg-[#162618] border-[#9BE529]/40'
                : 'bg-[#2A1519] border-rose-500/40'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {feedback.isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#9BE529]" />
                  <span className="text-[#9BE529]">{feedback.message}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-400" />
                  <span className="text-rose-300">{feedback.message}</span>
                </>
              )}
            </div>
            {feedback.explanation && (
              <p className="text-xs text-slate-300 leading-relaxed">{feedback.explanation}</p>
            )}
            <button
              onClick={handleNext}
              className={`w-full py-3.5 rounded-xl font-extrabold text-xs tracking-wider ${
                feedback.isCorrect ? 'bg-[#9BE529] text-[#0D1318]' : 'bg-rose-500 text-white'
              }`}
            >
              CONTINUAR
            </button>
          </div>
        ) : (
          <button
            disabled={!canVerify || isChecking}
            onClick={handleVerify}
            className={`w-full py-4 rounded-2xl font-extrabold text-xs tracking-wider flex items-center justify-center gap-2 transition ${
              canVerify
                ? 'bg-[#29B6F6] text-[#0D1318]'
                : 'bg-[#2A333B] text-slate-500 cursor-not-allowed'
            }`}
          >
            {isChecking ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" /> AVALIANDO...
              </>
            ) : (
              'VERIFICAR'
            )}
          </button>
        )}
      </footer>
    </div>
  );
};
