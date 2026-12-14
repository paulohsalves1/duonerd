import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { MasteryStatus, Question, Track, UserId, UserStats } from '../types';

export function getUserDisplayName(userId: UserId): string {
  return userId === 'paulo' ? 'Paulo' : 'Isabela';
}

export function calculateLevel(xp: number) {
  const level = Math.floor(xp / 500) + 1;
  const currentLevelXp = xp % 500;
  return { level, currentLevelXp, nextLevelXp: 500 };
}

export function getQuestionStatusForUser(q: Question, userId: UserId): MasteryStatus {
  if (q.userProgress && q.userProgress[userId]) {
    return q.userProgress[userId]!.status;
  }
  return q.status || 'desconhecido';
}

export function getNextMasteryStatus(current: MasteryStatus, isCorrect: boolean): MasteryStatus {
  if (!isCorrect) {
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

export function computeTrackStats(track: Track, userId?: UserId) {
  const total = track.questions.length || 1;
  let desconhecido = 0;
  let aprendido = 0;
  let consolidado = 0;
  let dominado = 0;
  let scoreSum = 0;

  for (const q of track.questions) {
    const status = userId ? getQuestionStatusForUser(q, userId) : q.status;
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

  const masteryPercent = Math.round((scoreSum / total) * 100);
  return { desconhecido, aprendido, consolidado, dominado, masteryPercent };
}

export function computeTopicProgress(track: Track, topicId: string, userId?: UserId): number {
  const qs = track.questions.filter((q) => q.topicId === topicId);
  if (!qs.length) return 0;
  const sum = qs.reduce((acc, q) => {
    const status = userId ? getQuestionStatusForUser(q, userId) : q.status;
    if (status === 'aprendido') return acc + 0.35;
    if (status === 'consolidado') return acc + 0.7;
    if (status === 'dominado') return acc + 1;
    return acc;
  }, 0);
  return Math.round((sum / qs.length) * 100);
}

export function updateStreak(stats: UserStats): UserStats {
  const today = new Date().toISOString().slice(0, 10);
  if (stats.lastStudyDate === today) return stats;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const newStreak = stats.lastStudyDate === yesterday ? stats.streak + 1 : 1;

  return {
    ...stats,
    streak: newStreak,
    lastStudyDate: today
  };
}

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
      const ctx = new AudioCtx();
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
      } else {
        osc.frequency.setValueAtTime(420, ctx.currentTime);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.06);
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
  const items: ReviewItem[] = [];
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  for (const track of tracks) {
    for (const q of track.questions) {
      const status = getQuestionStatusForUser(q, user);
      const lastRev = q.lastReviewedAt?.[user] || 0;
      const daysSince = (now - lastRev) / ONE_DAY;

      // Entra na revisão diária se:
      // 1. Está como 'aprendido' ou 'consolidado' (em andamento)
      // 2. Ou é 'desconhecido' em uma trilha já iniciada
      // 3. Ou está 'dominado' mas não é revisado há mais de 5 dias
      if (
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

  // Prioriza 'aprendido' (erros recentes), depois 'consolidado', depois mais antigos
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
