import React, { useEffect, useState } from 'react';
import { X, Clock, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Award, Zap } from 'lucide-react';
import { Question, Track, UserId, UserStats } from '../types';
import { getNextMasteryStatus, getQuestionStatusForUser, triggerFeedback } from '../js/gameEngine';

interface SimuladoScreenProps {
  track: Track;
  activeUser: UserId;
  stats: UserStats;
  onExit: () => void;
  onFinishSimulado: (updatedTrack: Track, xpEarned: number) => void;
}

export const SimuladoScreen: React.FC<SimuladoScreenProps> = ({
  track,
  activeUser,
  stats,
  onExit,
  onFinishSimulado
}) => {
  // Simulado prioriza objetivas e lacunas para correção instantânea da prova
  const examQuestions = track.questions;
  const totalSecondsInitial = Math.max(120, examQuestions.length * 45);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSecondsInitial);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted]);

  const currentQuestion = examQuestions[currentIndex];
  const answeredCount = Object.keys(answers).filter((k) => Boolean(answers[k]?.trim())).length;

  const isAnswerCorrect = (q: Question, ans: string): boolean => {
    if (!ans || !ans.trim()) return false;
    const normAns = ans.trim().toLowerCase();
    const normCorrect = q.correctAnswer.trim().toLowerCase();
    if (q.type === 'multiple_choice') {
      return normAns === normCorrect;
    }
    return normAns === normCorrect || normCorrect.includes(normAns) || normAns.includes(normCorrect.slice(0, 12));
  };

  const handleFinishExam = async () => {
    if (submitted) return;
    setSubmitted(true);

    let hits = 0;
    const updatedQuestions = track.questions.map((q) => {
      const userAns = answers[q.id] || '';
      const ok = isAnswerCorrect(q, userAns);
      if (ok) hits++;

      const currentStatus = getQuestionStatusForUser(q, activeUser);
      const nextStatus = getNextMasteryStatus(currentStatus, ok);
      const prevUserCorrect = q.userProgress?.[activeUser]?.correctCount || 0;

      return {
        ...q,
        status: nextStatus,
        userProgress: {
          ...(q.userProgress || {}),
          [activeUser]: {
            status: nextStatus,
            correctCount: ok ? prevUserCorrect + 1 : prevUserCorrect
          }
        }
      };
    });

    const xpEarned = hits * 15;
    await triggerFeedback(hits >= examQuestions.length / 2 ? 'success' : 'error', stats);
    onFinishSimulado({ ...track, questions: updatedQuestions }, xpEarned);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (submitted) {
    let correctCount = 0;
    examQuestions.forEach((q) => {
      if (isAnswerCorrect(q, answers[q.id] || '')) correctCount++;
    });
    const grade = examQuestions.length > 0 ? ((correctCount / examQuestions.length) * 10).toFixed(1) : '0.0';
    const xpEarned = correctCount * 15;

    return (
      <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col">
        <header className="flex items-center justify-between px-4 py-4 border-b border-white/5">
          <h1 className="font-bold text-base">Boletim do Simulado</h1>
          <button
            onClick={onExit}
            className="px-4 py-1.5 rounded-xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs"
          >
            CONCLUIR
          </button>
        </header>

        <div className="p-4 space-y-5 overflow-y-auto pb-10">
          {/* Card Nota Final */}
          <div className="bg-[#19232C] border border-[#F5B82E]/30 rounded-3xl p-5 text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#F5B82E]/15 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8 text-[#F5B82E]" />
            </div>
            <div className="text-3xl font-extrabold text-[#F5B82E]">Nota {grade}</div>
            <p className="text-xs text-slate-300">
              Você acertou <strong>{correctCount}</strong> de <strong>{examQuestions.length}</strong> questões
            </p>
            <div className="inline-flex items-center gap-1 text-xs font-bold text-[#9BE529] bg-[#9BE529]/10 px-3 py-1 rounded-full">
              <Zap className="w-3.5 h-3.5 fill-[#9BE529]" /> +{xpEarned} XP bônus de prova
            </div>
          </div>

          {/* Gabarito Comentado */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Gabarito Comentado
            </h2>
            {examQuestions.map((q, idx) => {
              const userAns = answers[q.id] || '';
              const ok = isAnswerCorrect(q, userAns);
              return (
                <div
                  key={q.id}
                  className={`rounded-2xl p-4 border space-y-2 ${
                    ok
                      ? 'bg-[#19232C] border-[#9BE529]/30'
                      : 'bg-rose-950/20 border-rose-500/40'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#9BE529] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs font-bold text-white">
                      {idx + 1}. {q.prompt}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 pl-6">
                    Sua resposta:{' '}
                    <span className={ok ? 'text-[#9BE529] font-semibold' : 'text-rose-300 font-semibold'}>
                      {userAns || '(Em branco)'}
                    </span>
                  </div>
                  {!ok && (
                    <div className="text-[11px] text-[#9BE529] pl-6 font-semibold">
                      Gabarito: {q.correctAnswer}
                    </div>
                  )}
                  {q.explanation && (
                    <p className="text-[11px] text-slate-300 pl-6 pt-1 border-t border-white/5">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between max-w-lg mx-auto w-full">
      {/* Header do Simulado */}
      <header className="flex items-center justify-between px-4 py-4 border-b border-white/5">
        <button
          onClick={onExit}
          className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold ${
            secondsLeft < 60
              ? 'bg-rose-500/20 text-rose-400 animate-pulse'
              : 'bg-[#19232C] text-[#F5B82E]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>
            {mins}:{secs}
          </span>
        </div>

        <div className="text-xs font-semibold text-slate-400">
          {answeredCount}/{examQuestions.length} respondidas
        </div>
      </header>

      {/* Navegação rápida entre questões */}
      <div className="px-4 py-2.5 flex gap-1.5 overflow-x-auto border-b border-white/5">
        {examQuestions.map((q, idx) => {
          const hasAns = Boolean(answers[q.id]?.trim());
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(idx)}
              className={`w-8 h-8 rounded-lg text-xs font-bold shrink-0 transition ${
                isCurrent
                  ? 'bg-[#9BE529] text-[#0D1318]'
                  : hasAns
                  ? 'bg-[#29B6F6]/20 text-[#29B6F6] border border-[#29B6F6]/40'
                  : 'bg-[#19232C] text-slate-400'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Questão Atual */}
      <main className="flex-1 px-5 py-5 overflow-y-auto space-y-5">
        <div>
          <span className="text-[11px] font-bold text-[#F5B82E] uppercase tracking-wider">
            Questão {currentIndex + 1} de {examQuestions.length}
          </span>
          <h2 className="text-base font-bold text-white leading-relaxed mt-2">
            {currentQuestion.prompt}
          </h2>
        </div>

        {currentQuestion.type === 'multiple_choice' ? (
          <div className="space-y-3">
            {(currentQuestion.options || []).map((opt, idx) => {
              const selected = answers[currentQuestion.id] === opt;
              return (
                <button
                  key={idx}
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))}
                  className={`w-full p-4 rounded-2xl border text-left font-medium text-sm transition ${
                    selected
                      ? 'bg-[#222F3B] border-[#9BE529] text-white'
                      : 'bg-[#19232C] border-white/10 text-slate-200'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            rows={4}
            inputMode="text"
            value={answers[currentQuestion.id] || ''}
            onChange={(e) =>
              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
            }
            placeholder="Escreva sua resposta..."
            className="w-full bg-[#19232C] border border-white/15 rounded-2xl p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9BE529]"
          />
        )}
      </main>

      {/* Controles Inferiores */}
      <footer className="p-4 border-t border-white/5 flex items-center gap-3">
        <button
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          className="p-3.5 rounded-2xl bg-[#19232C] disabled:opacity-30 text-white"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {currentIndex + 1 < examQuestions.length ? (
          <button
            onClick={() => setCurrentIndex((prev) => prev + 1)}
            className="flex-1 py-3.5 rounded-2xl bg-[#222F3B] hover:bg-[#2A3A48] text-white font-extrabold text-xs flex items-center justify-center gap-1"
          >
            PRÓXIMA <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleFinishExam}
            className="flex-1 py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs tracking-wide"
          >
            ENTREGAR PROVA ({answeredCount}/{examQuestions.length})
          </button>
        )}
      </footer>
    </div>
  );
};
