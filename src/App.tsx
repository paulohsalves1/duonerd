import React, { useEffect, useState } from 'react';
import { Track, UserId, UserStats } from './types';
import { loadTracks, loadUserStats, removeTrack, saveTrack, saveUserStats } from './js/storage';
import { getDueReviewItems, getUserDisplayName, updateStreak } from './js/gameEngine';
import { Header } from './components/Header';
import { NewTrackModal } from './components/NewTrackModal';
import { HomeScreen } from './screens/HomeScreen';
import { TrackDetail } from './screens/TrackDetail';
import { QuizScreen } from './screens/QuizScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ArenaScreen } from './screens/ArenaScreen';
import { DailyReviewScreen } from './screens/DailyReviewScreen';

type Screen = 'home' | 'detail' | 'quiz' | 'result' | 'settings' | 'arena' | 'daily_review';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [activeUser, setActiveUser] = useState<UserId>('paulo');
  const [stats, setStats] = useState<UserStats>({
    name: 'Paulo',
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    soundEnabled: true,
    hapticsEnabled: true,
    lightMode: false
  });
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
    loadTracks().then(setTracks);
  }, []);

  useEffect(() => {
    if (stats.lightMode) {
      document.body.classList.add('theme-light');
    } else {
      document.body.classList.remove('theme-light');
    }
  }, [stats.lightMode]);

  useEffect(() => {
    loadUserStats(activeUser).then((loaded) => {
      setStats({
        ...loaded,
        name: getUserDisplayName(activeUser)
      });
    });
  }, [activeUser]);

  const handleUpdateStats = async (updated: UserStats) => {
    setStats(updated);
    await saveUserStats(updated, activeUser);
  };

  const awardXpAndStreak = async (xpEarned: number) => {
    const streakUpdated = updateStreak(stats);
    const nextStats: UserStats = {
      ...streakUpdated,
      xp: streakUpdated.xp + xpEarned
    };
    await handleUpdateStats(nextStats);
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
    await awardXpAndStreak(xpEarned);
    setLastResult({ xpEarned, correctCount, totalAnswered, durationSec });
    setScreen('result');
  };

  if (screen === 'settings') {
    return (
      <SettingsScreen
        stats={stats}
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
