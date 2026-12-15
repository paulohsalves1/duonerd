import React, { useState } from 'react';
import { X, Zap, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { Question, Track, UserId, UserStats } from '../types';
import { evaluateOpenAnswer } from '../js/gemini';
import {
  getNextMasteryStatus,
  getQuestionStatusForUser,
  triggerFeedback,
  isAnswerCorrect
} from '../js/gameEngine';

interface QuizScreenProps {
  track: Track;
  topicId?: string;
  activeUser: UserId;
  stats: UserStats;
  onExit: () => void;
  onCompleteSession: (
    updatedTrack: Track,
    xpEarned: number,
    correctCount: number,
    totalAnswered: number,
    durationSec: number
  ) => void;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  track,
  topicId,
  activeUser,
  stats,
  onExit,
  onCompleteSession
}) => {
  const sessionQuestions = topicId
    ? track.questions.filter((q) => q.topicId === topicId)
    : track.questions;

  const [questions, setQuestions] = useState<Question[]>(sessionQuestions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [sessionXp, setSessionXp] = useState(0);
  const [correctTotal, setCorrectTotal] = useState(0);
  const [startTime] = useState(Date.now());
  const [discardedIds, setDiscardedIds] = useState<string[]>([]);

  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-[#0D1318] text-white flex flex-col items-center justify-center p-6">
        <p className="text-slate-400 mb-4">Nenhuma questão disponível neste tópico.</p>
        <button onClick={onExit} className="px-6 py-3 rounded-xl bg-[#9BE529] text-black font-bold">
          Voltar
        </button>
      </div>
    );
  }

  const progressPct = Math.round(((currentIndex + (checked ? 1 : 0)) / questions.length) * 100);

  const handleCheck = async () => {
    if (checked || evaluating) return;

    let correct = false;
    let feedback = currentQuestion.explanation;

    if (currentQuestion.type === 'multiple_choice') {
      if (!selectedOption) return;
      correct =
        selectedOption.trim().toLowerCase() ===
        currentQuestion.correctAnswer.trim().toLowerCase();
    } else if (currentQuestion.type === 'fill_blank') {
      if (!textAnswer.trim()) return;
      correct = isAnswerCorrect(textAnswer, currentQuestion.correctAnswer);
    } else {
      if (!textAnswer.trim()) return;
      setEvaluating(true);
      const evalRes = await evaluateOpenAnswer(
        currentQuestion.prompt,
        currentQuestion.correctAnswer,
        textAnswer
      );
      correct = evalRes.isCorrect;
      feedback = evalRes.feedback;
      setEvaluating(false);
      if (evalRes.unavailable) {
        setIsCorrect(false);
        setAiFeedback(feedback);
        setChecked(true);
        return;
      }
    }

    setIsCorrect(correct);
    setAiFeedback(feedback);
    setChecked(true);

    if (correct) {
      setSessionXp((prev) => prev + 10);
      setCorrectTotal((prev) => prev + 1);
      await triggerFeedback('success', stats);
    } else {
      await triggerFeedback('error', stats);
    }

    const currentStatus = getQuestionStatusForUser(currentQuestion, activeUser);
    const nextStatus = getNextMasteryStatus(currentStatus, correct);
    const prevUserCount =
      currentQuestion.userProgress?.[activeUser]?.correctCount ?? currentQuestion.correctCount ?? 0;
    const nextUserCount = correct ? prevUserCount + 1 : prevUserCount;

    setQuestions((prev) =>
      prev.map((q) =>
        q.id === currentQuestion.id
          ? {
              ...q,
              status: nextStatus,
              correctCount: nextUserCount,
              lastReviewedAt: {
                ...(q.lastReviewedAt || {}),
                [activeUser]: Date.now()
              },
              userProgress: {
                ...(q.userProgress || {}),
                [activeUser]: {
                  status: nextStatus,
                  correctCount: nextUserCount
                }
              }
            }
          : q
      )
    );
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption('');
      setTextAnswer('');
      setChecked(false);
      setAiFeedback('');
    } else {
      const updatedAllQuestions = track.questions
        .filter((q) => !discardedIds.includes(q.id))
        .map((orig) => {
        const modified = questions.find((q) => q.id === orig.id);
        return modified || orig;
      });
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onCompleteSession(
        { ...track, questions: updatedAllQuestions },
        sessionXp,
        correctTotal,
        questions.length,
        durationSec
      );
    }
  };

  const handleDiscardQuestion = () => {
    const filtered = questions.filter((q) => q.id !== currentQuestion.id);
    setDiscardedIds((prev) => [...prev, currentQuestion.id]);
    if (filtered.length === 0 || currentIndex >= filtered.length) {
      // descartou a última: encerra a sessão salvando o descarte
      const removed = [...discardedIds, currentQuestion.id];
      onCompleteSession(
        { ...track, questions: track.questions
            .filter((q) => !removed.includes(q.id))
            .map((o) => filtered.find((q) => q.id === o.id) || o) },
        sessionXp,
        correctTotal,
        filtered.length,
        Math.max(1, Math.round((Date.now() - startTime) / 1000))
      );
      return;
    }
    setQuestions(filtered);
    setCurrentIndex((prev) => Math.min(prev, filtered.length - 1));
    setSelectedOption('');
    setTextAnswer('');
    setChecked(false);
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
          className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex-1 h-3 bg-[#19232C] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#9BE529] rounded-full transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-[#F5B82E]">
          <Zap className="w-4 h-4 fill-[#F5B82E]" />
          <span>{sessionXp} XP</span>
        </div>

        <button
          onClick={handleDiscardQuestion}
          disabled={checked || evaluating}
          title="Descartar questão irrelevante"
          className="p-1.5 text-slate-500 hover:text-rose-400"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </header>

      <main className="flex-1 px-5 py-4 flex flex-col justify-start space-y-6 overflow-y-auto">
        <div>
          <span className="text-xs text-slate-400 font-medium">
            {currentQuestion.type === 'multiple_choice'
              ? 'Escolha a resposta correta'
              : currentQuestion.type === 'fill_blank'
              ? 'Complete a lacuna'
              : 'Responda com suas palavras'}
          </span>
          <h2 className="text-lg font-bold text-white leading-relaxed mt-2">
            {currentQuestion.prompt}
          </h2>
        </div>

        {currentQuestion.type === 'multiple_choice' ? (
          <div className="space-y-3">
            {(currentQuestion.options || []).map((opt, idx) => {
              const isSelected = selectedOption === opt;
              const isRightOption =
                opt.trim().toLowerCase() === currentQuestion.correctAnswer.trim().toLowerCase();

              let cardStyle = 'bg-[#19232C] border-white/10 text-slate-200';
              if (checked) {
                if (isRightOption) {
                  cardStyle = 'bg-[#9BE529]/15 border-[#9BE529] text-white';
                } else if (isSelected && !isRightOption) {
                  cardStyle = 'bg-rose-500/15 border-rose-500 text-rose-200';
                }
              } else if (isSelected) {
                cardStyle = 'bg-[#222F3B] border-[#9BE529] text-white';
              }

              return (
                <button
                  key={idx}
                  disabled={checked}
                  onClick={() => setSelectedOption(opt)}
                  className={`w-full p-4 rounded-2xl border text-center font-medium text-sm transition ${cardStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            <textarea
              rows={currentQuestion.type === 'open_ended' ? 4 : 2}
              inputMode="text"
              disabled={checked}
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              placeholder="Digite sua resposta..."
              className="w-full bg-[#19232C] border border-white/15 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9BE529]"
            />
          </div>
        )}
      </main>

      <footer className="p-4 border-t border-white/5 bg-[#0D1318]">
        {!checked ? (
          <button
            onClick={handleCheck}
            disabled={!canVerify || evaluating}
            className="w-full py-4 rounded-2xl bg-[#9BE529] disabled:bg-[#496322] disabled:text-slate-900 text-[#0D1318] font-extrabold text-sm tracking-wide transition"
          >
            {evaluating ? 'AVALIANDO RESPOSTA...' : 'VERIFICAR'}
          </button>
        ) : (
          <div
            className={`p-4 rounded-2xl space-y-3 ${
              isCorrect
                ? 'bg-[#9BE529]/15 border border-[#9BE529]/40'
                : 'bg-rose-500/15 border border-rose-500/40'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#9BE529]" />
                  <span className="text-[#9BE529]">Excelente! +10 XP</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-400" />
                  <span className="text-rose-300">
                    Resposta correta: {currentQuestion.correctAnswer}
                  </span>
                </>
              )}
            </div>
            {aiFeedback && <p className="text-xs text-slate-300 leading-relaxed">{aiFeedback}</p>}
            <button
              onClick={handleNext}
              className={`w-full py-3.5 rounded-xl font-extrabold text-sm ${
                isCorrect ? 'bg-[#9BE529] text-[#0D1318]' : 'bg-rose-500 text-white'
              }`}
            >
              CONTINUAR
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
