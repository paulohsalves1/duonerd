import React, { useEffect, useState } from 'react';
import { Track, UserStats } from './types';
import { loadTracks, loadUserStats, removeTrack, saveTrack, saveUserStats } from './js/storage';
import { updateStreak } from './js/gameEngine';
import { Header } from './components/Header';
import { NewTrackModal } from './components/NewTrackModal';
import { HomeScreen } from './screens/HomeScreen';
import { TrackDetail } from './screens/TrackDetail';
import { QuizScreen } from './screens/QuizScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SettingsScreen } from './screens/SettingsScreen';

type Screen = 'home' | 'detail' | 'quiz' | 'result' | 'settings';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [activeUser, setActiveUser] = useState<'voce' | 'isabela'>('voce');
  const [stats, setStats] = useState<UserStats>({
    name: 'Você',
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    soundEnabled: true,
    hapticsEnabled: true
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
    loadUserStats(activeUser).then((loaded) => {
      setStats({
        ...loaded,
        name: activeUser === 'voce' ? 'Você' : 'Isabela'
      });
    });
  }, [activeUser]);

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
    await saveTrack(updatedTrack);
    setTracks((prev) => prev.map((t) => (t.id === updatedTrack.id ? updatedTrack : t)));
    setSelectedTrack(updatedTrack);

    const streakUpdated = updateStreak(stats);
    const nextStats: UserStats = {
      ...streakUpdated,
      xp: streakUpdated.xp + xpEarned
    };
    await handleUpdateStats(nextStats);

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

  if (screen === 'detail' && selectedTrack) {
    return (
      <TrackDetail
        track={selectedTrack}
        onBack={() => setScreen('home')}
        onStartQuiz={(topicId) => {
          setSelectedTopicId(topicId);
          setScreen('quiz');
        }}
      />
    );
  }

  if (screen === 'quiz' && selectedTrack) {
    return (
      <QuizScreen
        track={selectedTrack}
        topicId={selectedTopicId}
        stats={stats}
        onExit={() => setScreen('detail')}
        onCompleteSession={handleCompleteSession}
      />
    );
  }

  if (screen === 'result' && selectedTrack) {
    return (
      <ResultScreen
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
        onSwitchUser={() => setActiveUser((prev) => (prev === 'voce' ? 'isabela' : 'voce'))}
      />

      <HomeScreen
        tracks={tracks}
        onSelectTrack={(track) => {
          setSelectedTrack(track);
          setScreen('detail');
        }}
        onDeleteTrack={handleDeleteTrack}
        onOpenNewTrack={() => setIsNewTrackOpen(true)}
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
