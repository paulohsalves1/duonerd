import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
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
import { getDueReviewItems, getUserDisplayName, updateStreak } from './js/gameEngine';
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
import { DuoArenaScreen } from './screens/DuoArenaScreen';
import { LoginScreen } from './screens/LoginScreen';
import { DailyReviewScreen } from './screens/DailyReviewScreen';

type Screen =
  | 'home'
  | 'detail'
  | 'quiz'
  | 'flashcards'
  | 'simulado'
  | 'matching'
  | 'daily_review'
  | 'result'
  | 'settings'
  | 'arena';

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
    loadUserStats(activeUser).then((loaded) => {
      setStats({
        ...loaded,
        name: getUserDisplayName(activeUser)
      });
    });
  }, [activeUser, authUser]);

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

  const handleTrackCreated = async (newTrack: Track) => {
    await saveTrack(newTrack);
    setTracks((prev) => [newTrack, ...prev]);
    setSelectedTrack(newTrack);
    setScreen('detail');
  };

  const handleUpdateTrack = async (updated: Track) => {
    await saveTrack(updated);
    setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setSelectedTrack(updated);
  };

  const handleDeleteTrack = async (trackId: string) => {
    await removeTrack(trackId);
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
  };

  const awardXpAndStreak = async (xpEarned: number) => {
    if (xpEarned <= 0) return;
    const streakUpdated = updateStreak(stats);
    await handleUpdateStats({
      ...streakUpdated,
      xp: streakUpdated.xp + xpEarned
    });
  };

  const handleCompleteSession = async (
    updatedTrack: Track,
    xpEarned: number,
    correctCount: number,
    totalAnswered: number,
    durationSec: number
  ) => {
    await handleUpdateTrack(updatedTrack);
    await awardXpAndStreak(xpEarned);
    setLastResult({ xpEarned, correctCount, totalAnswered, durationSec });
    setScreen('result');
  };

  const handleFinishFlashcards = async (updatedTrack: Track, xpEarned: number) => {
    await handleUpdateTrack(updatedTrack);
    await awardXpAndStreak(xpEarned);
    setScreen('detail');
  };

  const handleFinishSimulado = async (updatedTrack: Track, xpEarned: number) => {
    await handleUpdateTrack(updatedTrack);
    await awardXpAndStreak(xpEarned);
  };

  const handleCompleteMatching = async (xpEarned: number) => {
    await awardXpAndStreak(xpEarned);
    setScreen('detail');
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
      <DuoArenaScreen
        tracks={tracks}
        onBack={() => setScreen('home')}
        onDuelTrack={(track) => {
          setSelectedTrack(track);
          setScreen('detail');
        }}
      />
    );
  }

  if (screen === 'detail' && selectedTrack) {
    return (
      <TrackDetail
        track={selectedTrack}
        activeUser={activeUser}
        currentUserName={stats.name}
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
        onFinishFlashcards={handleFinishFlashcards}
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
        onFinishSimulado={handleFinishSimulado}
      />
    );
  }

  if (screen === 'matching' && selectedTrack) {
    return (
      <MatchingScreen
        track={selectedTrack}
        stats={stats}
        onExit={() => setScreen('detail')}
        onCompleteMatching={handleCompleteMatching}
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
          setTracks(updatedTracks);
          for (const tr of updatedTracks) {
            await saveTrack(tr);
          }
          await awardXpAndStreak(xpEarned);
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'result' && selectedTrack) {
    return (
      <ResultScreen
        trackTitle={selectedTrack.title}
        userName={stats.name}
        xpEarned={lastResult.xpEarned}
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
        onOpenSettings={() => setScreen('settings')}
        onOpenArena={() => setScreen('arena')}
        onSwitchUser={() => setActiveUser((prev) => (prev === 'paulo' ? 'isabela' : 'paulo'))}
      />

      <HomeScreen
        tracks={tracks}
        activeUser={activeUser}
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
      />
    </div>
  );
}
