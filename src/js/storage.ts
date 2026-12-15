import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  getDoc,
  orderBy,
  query
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { Track, UserId, UserStats } from '../types';
import { getUserDisplayName } from './gameEngine';

const LOCAL_TRACKS_KEY = 'duonerd_tracks_v1';
const LOCAL_STATS_KEY = 'duonerd_stats_v1';

export function getDefaultStats(userId: UserId): UserStats {
  return {
    name: getUserDisplayName(userId),
    xp: 0,
    stars: 0,
    streak: 0,
    lastStudyDate: null,
    soundEnabled: true,
    hapticsEnabled: true,
    lightMode: false
  };
}

const PENDING_KEY = 'duonerd_pending_v1';

// id -> true (excluir) | false (enviar)
function readPending(): Record<string, boolean> {
  return JSON.parse(localStorage.getItem(PENDING_KEY) || '{}');
}

function setPending(id: string, value?: boolean) {
  const p = readPending();
  if (value === undefined) delete p[id];
  else p[id] = value;
  localStorage.setItem(PENDING_KEY, JSON.stringify(p));
}

function push(track: Track) {
  if (!db) return;
  setDoc(doc(db, 'tracks', track.id), track)
    .then(() => setPending(track.id))
    .catch((err) => console.warn('Erro ao sincronizar trilha no Firebase:', err));
}

function pushDelete(id: string) {
  if (!db) return;
  deleteDoc(doc(db, 'tracks', id))
    .then(() => setPending(id))
    .catch((err) => console.warn('Erro ao apagar trilha no Firebase:', err));
}

export async function loadTracks(): Promise<Track[]> {
  try {
    if (isFirebaseConfigured && db) {
      const q = query(collection(db, 'tracks'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (snap.metadata.fromCache) return readLocalTracks();
      const pending = readPending();
      const unsent = readLocalTracks().filter((t) => pending[t.id] === false);
      unsent.forEach(push);
      Object.keys(pending).filter((id) => pending[id]).forEach(pushDelete);
      const merged = [
        ...unsent,
        ...snap.docs.map((d) => d.data() as Track).filter((t) => !(t.id in pending))
      ].sort((x, y) => y.createdAt - x.createdAt);
      localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch (err) {
    console.warn('Usando cache local para trilhas:', err);
  }

  return readLocalTracks();
}

function readLocalTracks(): Track[] {
  const raw = localStorage.getItem(LOCAL_TRACKS_KEY);
  return raw ? (JSON.parse(raw) as Track[]) : [];
}

export async function saveTrack(track: Track): Promise<void> {
  const existing = readLocalTracks();
  const updated = [track, ...existing.filter((t) => t.id !== track.id)];
  localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(updated));

  setPending(track.id, false);
  push(track);
}

export async function removeTrack(trackId: string): Promise<void> {
  const existing = readLocalTracks();
  const updated = existing.filter((t) => t.id !== trackId);
  localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(updated));

  setPending(trackId, true);
  pushDelete(trackId);
}

export async function loadUserStats(userId: UserId = 'paulo'): Promise<UserStats> {
  const localRaw = localStorage.getItem(`${LOCAL_STATS_KEY}_${userId}`);
  const localStats: UserStats = localRaw ? JSON.parse(localRaw) : getDefaultStats(userId);

  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'users', userId));
      if (snap.exists()) {
        const remote = snap.data() as UserStats;
        const newer = (remote.lastStudyDate || '') >= (localStats.lastStudyDate || '') ? remote : localStats;
        const merged = {
          ...localStats,
          ...remote,
          xp: Math.max(localStats.xp || 0, remote.xp || 0),
          stars: Math.max(localStats.stars || 0, remote.stars || 0),
          streak: newer.streak,
          lastStudyDate: newer.lastStudyDate
        };
        localStorage.setItem(`${LOCAL_STATS_KEY}_${userId}`, JSON.stringify(merged));
        return merged;
      }
    } catch (err) {
      console.warn('Erro ao carregar perfil no Firebase:', err);
    }
  }

  return localStats;
}

export async function saveUserStats(stats: UserStats, userId: UserId = 'paulo'): Promise<void> {
  localStorage.setItem(`${LOCAL_STATS_KEY}_${userId}`, JSON.stringify(stats));

  if (isFirebaseConfigured && db) {
    setDoc(doc(db, 'users', userId), stats, { merge: true }).catch((err) => console.warn('Erro ao salvar perfil no Firebase:', err));
  }
}
