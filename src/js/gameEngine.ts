import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { MasteryStatus, Question, Track, UserId, UserStats } from '../types';

export function getUserDisplayName(user: UserId): string {
  if (user === 'paulo') return 'Paulo';
  if (user === 'isabela') return 'Isabela';
  return 'Duda';
}

function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.!?;,"']+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAnswerCorrect(answer: string, expected: string): boolean {
  const a = normalizeAnswer(answer);
  return a !== '' && a === normalizeAnswer(expected);
}

function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function calculateLevel(xp: number) {
  const level = Math.floor(xp / 500) + 1;
  const currentLevelXp = xp % 500;
  return { level, currentLevelXp, nextLevelXp: 500 };
}

export function getQuestionStatusForUser(q: Question, user?: UserId): MasteryStatus {
  if (user && q.userProgress?.[user]?.status) {
    return q.userProgress[user]!.status;
  }
  return q.status || 'desconhecido';
}

export function getNextMasteryStatus(current: MasteryStatus, isCorrect: boolean): MasteryStatus {
  if (!isCorrect) {
    if (current === 'desconhecido') return 'desconhecido';
    if (current === 'consolidado') return 'aprendido';
    return current === 'dominado' ? 'consolidado' : 'aprendido';
  }
  switch (current) {
    case 'desconhecido':
      return 'aprendido';
    case 'aprendido':
      return 'consolidado';
    case 'consolidado':
    case 'dominado':
      return 'dominado';
  }
}

export function computeTrackStats(track: Track, user?: UserId) {
  const total = track.questions.length;
  const divisor = total || 1;
  let desconhecido = 0;
  let aprendido = 0;
  let consolidado = 0;
  let dominado = 0;
  let scoreSum = 0;

  for (const q of track.questions) {
    const status = getQuestionStatusForUser(q, user);
    if (status === 'desconhecido') {
      desconhecido++;
    } else if (status === 'aprendido') {
      aprendido++;
      scoreSum += 0.35;
    } else if (status === 'consolidado') {
      consolidado++;
      scoreSum += 0.7;
    } else if (status === 'dominado') {
      dominado++;
      scoreSum += 1;
    }
  }

  const masteryPercent = Math.round((scoreSum / divisor) * 100);
  return { total, desconhecido, aprendido, consolidado, dominado, masteryPercent };
}

export function computeTopicProgress(track: Track, topicId: string, user?: UserId): number {
  const qs = track.questions.filter((q) => q.topicId === topicId);
  if (!qs.length) return 0;
  const sum = qs.reduce((acc, q) => {
    const status = getQuestionStatusForUser(q, user);
    if (status === 'aprendido') return acc + 0.35;
    if (status === 'consolidado') return acc + 0.7;
    if (status === 'dominado') return acc + 1;
    return acc;
  }, 0);
  return Math.round((sum / qs.length) * 100);
}

export function updateStreak(stats: UserStats): UserStats {
  const today = localDate();
  if (stats.lastStudyDate === today) return stats;

  const yesterday = localDate(new Date(Date.now() - 86400000));
  const newStreak = stats.lastStudyDate === yesterday ? stats.streak + 1 : 1;

  return {
    ...stats,
    streak: newStreak,
    lastStudyDate: today
  };
}

export async function notifyRoutineWebhook(trackTitle: string, starsTotal: number) {
  const webhookUrl = (localStorage.getItem('duonerd_routine_webhook') || '').trim();
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'duda_star_earned',
        child: 'Duda',
        starsEarned: 1,
        totalStars: starsTotal,
        trackTitle,
        timestamp: new Date().toISOString()
      })
    });
  } catch (err) {
    console.warn('Falha ao enviar webhook para App de Rotina:', err);
  }
}

let audioCtx: AudioContext | null = null;

export async function triggerFeedback(type: 'success' | 'error' | 'tap', stats: UserStats) {
  if (stats.hapticsEnabled) {
    try {
      await Haptics.impact({
        style: type === 'tap' ? ImpactStyle.Light : ImpactStyle.Heavy
      });
    } catch {
      // Ignora no navegador desktop
    }
  }

  if (stats.soundEnabled && typeof window !== 'undefined') {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = (audioCtx ??= new AudioCtx());
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.18);
      } else if (type === 'error') {
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.setValueAtTime(175, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.22);
      }
    } catch {
      // Ignora bloqueio de autoplay
    }
  }
}

export interface ReviewItem {
  trackId: string;
  trackTitle: string;
  question: Question;
}

export function getDueReviewItems(tracks: Track[], user: UserId): ReviewItem[] {
  const relevantTracks = tracks.filter((t) =>
    user === 'duda' ? Boolean(t.isKidsTrack) : !t.isKidsTrack
  );
  const items: ReviewItem[] = [];
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  for (const track of relevantTracks) {
    for (const q of track.questions) {
      const status = getQuestionStatusForUser(q, user);
      const lastRev = q.lastReviewedAt?.[user] || 0;
      const daysSince = (now - lastRev) / ONE_DAY;

      if (
        (status === 'desconhecido' && lastRev > 0) ||
        status === 'aprendido' ||
        status === 'consolidado' ||
        (status === 'dominado' && daysSince >= 5)
      ) {
        items.push({
          trackId: track.id,
          trackTitle: track.title,
          question: q
        });
      }
    }
  }

  const weight: Record<MasteryStatus, number> = {
    aprendido: 1,
    consolidado: 2,
    desconhecido: 3,
    dominado: 4
  };

  return items.sort((a, b) => {
    const wa = weight[getQuestionStatusForUser(a.question, user)];
    const wb = weight[getQuestionStatusForUser(b.question, user)];
    if (wa !== wb) return wa - wb;
    return (a.question.lastReviewedAt?.[user] || 0) - (b.question.lastReviewedAt?.[user] || 0);
  });
}
