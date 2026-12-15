import React, { useEffect, useRef, useState } from 'react';
import { X, Clock, CheckCircle2, XCircle, Award } from 'lucide-react';
import { evaluateOpenAnswer } from '../js/gemini';
import { Question, Track, UserId, UserStats } from '../types';
import { getNextMasteryStatus, getQuestionStatusForUser, triggerFeedback, isAnswerCorrect } from '../js/gameEngine';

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
  const mcQuestions = track.questions.filter((q) => q.type === 'multiple_choice');
  const questions = mcQuestions.length >= 3 ? mcQuestions : track.questions;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(questions.length * 60);
  const [submitted, setSubmitted] = useState(false);
  // null = a IA não conseguiu avaliar
  const [grades, setGrades] = useState<Record<string, boolean | null> | null>(null);
  const saved = useRef(false);

  useEffect(() => {
    if (!submitted) return;
    const open = questions.filter((q) => q.type === 'open_ended' && answers[q.id]?.trim());
    Promise.all(
      open.map(async (q) => {
        const r = await evaluateOpenAnswer(q.prompt, q.correctAnswer, answers[q.id]);
        return [q.id, r.unavailable ? null : r.isCorrect] as const;
      })
    ).then((list) => setGrades(Object.fromEntries(list)));
  }, [submitted]);

  const isRightAnswer = (q: Question) =>
    q.type === 'open_ended'
      ? grades?.[q.id] === true
      : isAnswerCorrect(answers[q.id] || '', q.correctAnswer);

  useEffect(() => {
    if (submitted) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (submitted) {
    let correctCount = 0;
    questions.forEach((q) => {
      if (isRightAnswer(q)) {
        correctCount++;
      }
    });

    const grade = questions.length > 0 ? ((correctCount / questions.length) * 10).toFixed(1) : '0.0';
    const xpEarned = correctCount * 15;

    const handleSaveAndExit = () => {
      if (saved.current || !grades) return;
      saved.current = true;
      const updatedQuestions = track.questions.map((q) => {
        const ans = (answers[q.id] || '').trim().toLowerCase();
        if (!ans || grades?.[q.id] === null) return q;
        const isRight = isRightAnswer(q);
        const curStatus = getQuestionStatusForUser(q, activeUser);
        const nextStatus = getNextMasteryStatus(curStatus, isRight);
        const prevCount = q.userProgress?.[activeUser]?.correctCount || 0;
        return {
          ...q,
          status: nextStatus,
          lastReviewedAt: { ...(q.lastReviewedAt || {}), [activeUser]: Date.now() },
          userProgress: {
            ...(q.userProgress || {}),
            [activeUser]: {
              status: nextStatus,
              correctCount: isRight ? prevCount + 1 : prevCount
            }
          }
        };
      });
      onFinishSimulado({ ...track, questions: updatedQuestions }, xpEarned);
    };

    return (
      <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col">
        <header className="flex items-center justify-between px-4 py-4 border-b border-white/10">
          <h1 className="font-bold text-base">Boletim do Simulado</h1>
          <span className="text-xs font-extrabold text-[#9BE529]">+{xpEarned} XP</span>
        </header>

        <div className="p-4 space-y-5 overflow-y-auto flex-1">
          <div className="bg-[#19232C] border border-[#F5B82E]/40 rounded-3xl p-5 text-center space-y-2">
            <Award className="w-10 h-10 text-[#F5B82E] mx-auto" />
            <div className="text-3xl font-extrabold text-[#F5B82E]">Nota {grade}</div>
            <p className="text-xs text-slate-300">
              Você acertou {correctCount} de {questions.length} questões
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase text-slate-400">Gabarito Comentado</h2>
            {questions.map((q, i) => {
              const userAns = answers[q.id] || '(Em branco)';
              const isRight = isRightAnswer(q);
              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isRight
                      ? 'bg-[#162618] border-[#9BE529]/30'
                      : 'bg-[#2A1519] border-rose-500/30'
                  }`}
                >
                  <div className="flex items-start gap-2 font-semibold text-xs text-white">
                    {isRight ? (
                      <CheckCircle2 className="w-4 h-4 text-[#9BE529] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <span>
                      {i + 1}. {q.prompt}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 pl-6">
                    Sua resposta: <strong>{userAns}</strong>
                  </div>
                  {!isRight && (
                    <div className="text-[11px] text-[#9BE529] pl-6">
                      Correta: <strong>{q.correctAnswer}</strong>
                    </div>
                  )}
                  {q.explanation && (
                    <p className="text-[11px] text-slate-400 pl-6 pt-1">{q.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleSaveAndExit}
            disabled={!grades}
            className="w-full py-4 rounded-2xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs tracking-wider"
          >
            {grades ? 'CONCLUIR E SALVAR XP' : 'CORRIGINDO COM IA...'}
          </button>
        </div>
      </div>
    );
  }

  const current = questions[currentIdx];

  return (
    <div className="min-h-screen bg-[#0D1318] text-white max-w-lg mx-auto w-full flex flex-col justify-between">
      <header className="px-4 py-3 border-b border-white/10 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={onExit}
            className="w-8 h-8 rounded-full bg-[#19232C] flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19232C] text-xs font-bold text-[#F5B82E]">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {mins}:{secs}
            </span>
          </div>

          <button
            onClick={() => setSubmitted(true)}
            className="px-3 py-1.5 rounded-xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs"
          >
            Entregar
          </button>
        </div>

        {/* Navegador numérico rápido */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {questions.map((q, idx) => {
            const answered = Boolean(answers[q.id]);
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                onClick={() => setCurrentIdx(idx)}
                className={`w-7 h-7 rounded-lg text-xs font-bold shrink-0 border ${
                  isCurrent
                    ? 'border-[#9BE529] bg-[#9BE529] text-[#0D1318]'
                    : answered
                    ? 'border-[#29B6F6]/50 bg-[#29B6F6]/20 text-white'
                    : 'border-white/10 bg-[#19232C] text-slate-400'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 p-5 space-y-5 overflow-y-auto">
        <div className="text-xs font-bold text-slate-400">
          Questão {currentIdx + 1} de {questions.length}
        </div>
        <h2 className="text-base font-bold leading-relaxed">{current.prompt}</h2>

        {current.type === 'multiple_choice' ? (
          <div className="space-y-2.5">
            {(current.options || []).map((opt, idx) => {
              const selected = answers[current.id] === opt;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    triggerFeedback('tap', stats);
                    setAnswers((prev) => ({ ...prev, [current.id]: opt }));
                  }}
                  className={`w-full p-4 rounded-2xl border text-left text-sm font-medium transition ${
                    selected
                      ? 'bg-[#222F3B] border-[#9BE529] text-white'
                      : 'bg-[#19232C] border-white/10 text-slate-300'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            rows={3}
            value={answers[current.id] || ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [current.id]: e.target.value }))}
            placeholder="Digite sua resposta..."
            className="w-full bg-[#19232C] border border-white/15 rounded-2xl p-4 text-sm text-white"
          />
        )}
      </main>

      <footer className="p-4 border-t border-white/10 grid grid-cols-2 gap-3">
        <button
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="py-3.5 rounded-2xl bg-[#19232C] disabled:opacity-40 font-bold text-xs"
        >
          ← ANTERIOR
        </button>
        {currentIdx + 1 < questions.length ? (
          <button
            onClick={() => setCurrentIdx((i) => i + 1)}
            className="py-3.5 rounded-2xl bg-[#222F3B] font-bold text-xs text-white"
          >
            PRÓXIMA →
          </button>
        ) : (
          <button
            onClick={() => setSubmitted(true)}
            className="py-3.5 rounded-2xl bg-[#9BE529] text-[#0D1318] font-extrabold text-xs"
          >
            FINALIZAR PROVA
          </button>
        )}
      </footer>
    </div>
  );
};
