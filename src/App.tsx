import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';
import { Track, UserId, UserStats } from './types';
import {
  getDefaultStats,
  loadTracks,
  loadUserStats,
  removeTrack,
  saveTrack,
  saveUserStats
} from './js/storage';
import {
  getDueReviewItems,
  getUserDisplayName,
  updateStreak
} from './js/gameEngine';
import { sendStarToRotina } from './js/rotina';
import { syncGeminiKey } from './js/gemini';
import { resolveUserIdFromEmail, subscribeToAuth } from './js/auth';
import { Header } from './components/Header';
import { NewTrackModal } from './components/NewTrackModal';
import { HomeScreen } from './screens/HomeScreen';
import { TrackDetail } from './screens/TrackDetail';
import { QuizScreen } from './screens/QuizScreen';
import { FlashcardsScreen } from './screens/FlashcardsScreen';
import { SimuladoScreen } from './screens/SimuladoScreen';
import { MatchingScreen } from './screens/MatchingScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ArenaScreen } from './screens/ArenaScreen';
import { DailyReviewScreen } from './screens/DailyReviewScreen';
import { LoginScreen } from './screens/LoginScreen';

type Screen =
  | 'home'
  | 'detail'
  | 'quiz'
  | 'flashcards'
  | 'simulado'
  | 'matching'
  | 'result'
  | 'settings'
  | 'arena'
  | 'daily_review';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [screen, setScreen] = useState<Screen>('home');
  const [activeUser, setActiveUser] = useState<UserId>('paulo');
  const [stats, setStats] = useState<UserStats>(() => getDefaultStats('paulo'));
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | undefined>(undefined);
  const [isNewTrackOpen, setIsNewTrackOpen] = useState(false);

  const [lastResult, setLastResult] = useState({
    xpEarned: 0,
    starEarned: false,
    correctCount: 0,
    totalAnswered: 0,
    durationSec: 0
  });

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setAuthUser(user);
      if (user) {
        const detected = resolveUserIdFromEmail(user.email);
        setActiveUser(detected);
      }
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authUser) return;
    syncGeminiKey();
    loadTracks().then(setTracks);
  }, [authUser]);

  useEffect(() => {
    if (stats.lightMode) {
      document.body.classList.add('theme-light');
    } else {
      document.body.classList.remove('theme-light');
    }
  }, [stats.lightMode]);

  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    loadUserStats(activeUser).then((loaded) => {
      if (cancelled) return;
      setStats({
        ...loaded,
        name: getUserDisplayName(activeUser)
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeUser, authUser]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = NativeApp.addListener('backButton', () => {
      if (isNewTrackOpen) setIsNewTrackOpen(false);
      else if (['quiz', 'flashcards', 'simulado', 'matching', 'result'].includes(screen)) setScreen('detail');
      else if (screen !== 'home') setScreen('home');
      else NativeApp.exitApp();
    });
    return () => {
      listener.then((l) => l.remove());
    };
  }, [screen, isNewTrackOpen]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0D1318] text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#9BE529] animate-spin" />
      </div>
    );
  }

  if (!authUser) {
    return <LoginScreen />;
  }

  const handleUpdateStats = async (updated: UserStats) => {
    setStats(updated);
    await saveUserStats(updated, activeUser);
  };

  const awardXpAndStreak = async (xpEarned: number, earnedStar = false, trackTitle = '') => {
    // relê o perfil ativo para nunca gravar o XP de um usuário em outro
    const streakUpdated = updateStreak({
      ...(await loadUserStats(activeUser)),
      name: getUserDisplayName(activeUser)
    });
    const nextStars = (streakUpdated.stars || 0) + (earnedStar ? 1 : 0);
    const nextStats: UserStats = {
      ...streakUpdated,
      xp: streakUpdated.xp + xpEarned,
      stars: nextStars
    };
    await handleUpdateStats(nextStats);
    if (earnedStar && activeUser === 'duda') {
      void sendStarToRotina(trackTitle);
    }
  };

  const handleTrackCreated = async (newTrack: Track) => {
    await saveTrack(newTrack);
    setTracks((prev) => [newTrack, ...prev]);
    setSelectedTrack(newTrack);
    setScreen('detail');
  };

  const handleUpdateTrack = async (updatedTrack: Track) => {
    await saveTrack(updatedTrack);
    setTracks((prev) => prev.map((t) => (t.id === updatedTrack.id ? updatedTrack : t)));
    setSelectedTrack(updatedTrack);
  };

  const handleDeleteTrack = async (trackId: string) => {
    await removeTrack(trackId);
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
  };

  const handleCompleteSession = async (
    updatedTrack: Track,
    xpEarned: number,
    correctCount: number,
    totalAnswered: number,
    durationSec: number
  ) => {
    await handleUpdateTrack(updatedTrack);
    const accuracy = totalAnswered > 0 ? correctCount / totalAnswered : 0;
    const starEarned = activeUser === 'duda' && accuracy >= 0.6;

    await awardXpAndStreak(xpEarned, starEarned, updatedTrack.title);
    setLastResult({ xpEarned, starEarned, correctCount, totalAnswered, durationSec });
    setScreen('result');
  };

  const cycleUser = () => {
    setActiveUser((prev) => (prev === 'paulo' ? 'isabela' : prev === 'isabela' ? 'duda' : 'paulo'));
  };

  if (screen === 'settings') {
    return (
      <SettingsScreen
        stats={stats}
        userEmail={authUser.email || ''}
        activeUser={activeUser}
        onSwitchUser={setActiveUser}
        onUpdateStats={handleUpdateStats}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'arena') {
    return (
      <ArenaScreen
        tracks={tracks}
        onBack={() => setScreen('home')}
        onSelectTrack={(track) => {
          setSelectedTrack(track);
          setScreen('detail');
        }}
      />
    );
  }

  if (screen === 'daily_review') {
    const dueItems = getDueReviewItems(tracks, activeUser);
    return (
      <DailyReviewScreen
        items={dueItems}
        tracks={tracks}
        activeUser={activeUser}
        stats={stats}
        onExit={() => setScreen('home')}
        onCompleteReview={async (updatedTracks, xpEarned) => {
          const changed = updatedTracks.filter((tr) => !tracks.includes(tr));
          setTracks(updatedTracks);
          for (const tr of changed) {
            await saveTrack(tr);
          }
          await awardXpAndStreak(xpEarned);
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'detail' && selectedTrack) {
    return (
      <TrackDetail
        track={selectedTrack}
        activeUser={activeUser}
        onBack={() => setScreen('home')}
        onStartQuiz={(topicId) => {
          setSelectedTopicId(topicId);
          setScreen('quiz');
        }}
        onStartFlashcards={(topicId) => {
          setSelectedTopicId(topicId);
          setScreen('flashcards');
        }}
        onStartSimulado={() => setScreen('simulado')}
        onStartMatching={() => setScreen('matching')}
        onUpdateTrack={handleUpdateTrack}
      />
    );
  }

  if (screen === 'quiz' && selectedTrack) {
    return (
      <QuizScreen
        track={selectedTrack}
        topicId={selectedTopicId}
        activeUser={activeUser}
        stats={stats}
        onExit={() => setScreen('detail')}
        onCompleteSession={handleCompleteSession}
      />
    );
  }

  if (screen === 'flashcards' && selectedTrack) {
    return (
      <FlashcardsScreen
        track={selectedTrack}
        topicId={selectedTopicId}
        activeUser={activeUser}
        stats={stats}
        onExit={() => setScreen('detail')}
        onFinishFlashcards={async (updatedTrack, xpEarned) => {
          await handleUpdateTrack(updatedTrack);
          await awardXpAndStreak(xpEarned);
          setScreen('detail');
        }}
      />
    );
  }

  if (screen === 'simulado' && selectedTrack) {
    return (
      <SimuladoScreen
        track={selectedTrack}
        activeUser={activeUser}
        stats={stats}
        onExit={() => setScreen('detail')}
        onFinishSimulado={async (updatedTrack, xpEarned) => {
          await handleUpdateTrack(updatedTrack);
          await awardXpAndStreak(xpEarned);
          setScreen('detail');
        }}
      />
    );
  }

  if (screen === 'matching' && selectedTrack) {
    return (
      <MatchingScreen
        track={selectedTrack}
        stats={stats}
        onExit={() => setScreen('detail')}
        onFinishMatching={async (xpEarned) => {
          await awardXpAndStreak(xpEarned);
          setScreen('detail');
        }}
      />
    );
  }

  if (screen === 'result' && selectedTrack) {
    return (
      <ResultScreen
        trackTitle={selectedTrack.title}
        userName={stats.name}
        activeUser={activeUser}
        xpEarned={lastResult.xpEarned}
        starEarned={lastResult.starEarned}
        correctCount={lastResult.correctCount}
        totalAnswered={lastResult.totalAnswered}
        durationSec={lastResult.durationSec}
        onGoHome={() => setScreen('home')}
        onContinuePlaying={() => setScreen('detail')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0D1318] text-white flex flex-col justify-between relative">
      <Header
        stats={stats}
        activeUser={activeUser}
        onOpenSettings={() => setScreen('settings')}
        onOpenArena={() => setScreen('arena')}
        onSwitchUser={cycleUser}
      />

      <HomeScreen
        tracks={tracks}
        activeUser={activeUser}
        starsCount={stats.stars || 0}
        onSelectTrack={(track) => {
          setSelectedTrack(track);
          setScreen('detail');
        }}
        onDeleteTrack={handleDeleteTrack}
        onOpenNewTrack={() => setIsNewTrackOpen(true)}
        onOpenArena={() => setScreen('arena')}
        onStartDailyReview={() => setScreen('daily_review')}
      />

      <NewTrackModal
        isOpen={isNewTrackOpen}
        onClose={() => setIsNewTrackOpen(false)}
        onTrackCreated={handleTrackCreated}
        currentUser={stats.name}
        isKidsMode={activeUser === 'duda'}
      />
    </div>
  );
}
