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

export async function loadTracks(): Promise<Track[]> {
  try {
    if (isFirebaseConfigured && db) {
      const q = query(collection(db, 'tracks'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const remote = snap.docs.map((d) => d.data() as Track);
      localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(remote));
      return remote;
    }
  } catch (err) {
    console.warn('Usando cache local para trilhas:', err);
  }

  const raw = localStorage.getItem(LOCAL_TRACKS_KEY);
  return raw ? (JSON.parse(raw) as Track[]) : [];
}

export async function saveTrack(track: Track): Promise<void> {
  const existing = await loadTracks();
  const updated = [track, ...existing.filter((t) => t.id !== track.id)];
  localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'tracks', track.id), track);
    } catch (err) {
      console.warn('Erro ao sincronizar trilha no Firebase:', err);
    }
  }
}

export async function removeTrack(trackId: string): Promise<void> {
  const existing = await loadTracks();
  const updated = existing.filter((t) => t.id !== trackId);
  localStorage.setItem(LOCAL_TRACKS_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'tracks', trackId));
    } catch (err) {
      console.warn('Erro ao apagar trilha no Firebase:', err);
    }
  }
}

export async function loadUserStats(userId: UserId = 'paulo'): Promise<UserStats> {
  const localRaw = localStorage.getItem(`${LOCAL_STATS_KEY}_${userId}`);
  const localStats: UserStats = localRaw ? JSON.parse(localRaw) : getDefaultStats(userId);

  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'users', userId));
      if (snap.exists()) {
        const merged = { ...localStats, ...(snap.data() as UserStats) };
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
    try {
      await setDoc(doc(db, 'users', userId), stats, { merge: true });
    } catch (err) {
      console.warn('Erro ao salvar perfil no Firebase:', err);
    }
  }
}
