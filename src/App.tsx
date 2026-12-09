import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { GameItem, UserStats, AppSettings } from './types';
import { GAMES_LIST } from './data/gamesList';
import { storage } from './utils/storage';
import { sound } from './utils/audio';
import { Home } from './components/Home';
import { GameInstructions } from './components/common/GameInstructions';
import { GameSessionContext } from './components/common/GameSessionContext';
import { endGameSession, initializeAnonymousTracking, startGameSession, subscribeToSyncState, touchAppSession, type SyncState } from './utils/analytics';

const GAME_THEME_COLORS: Record<string, { primary: string; secondary: string; accent: string }> = {
  snake:{primary:'#4CEB73',secondary:'#7B4DFF',accent:'#FFE55C'}, 'game-2048':{primary:'#B8F04A',secondary:'#FF8A3D',accent:'#FFE45C'},
  tictactoe:{primary:'#FF4F8B',secondary:'#67D8FF',accent:'#FFE45C'}, 'connect-four':{primary:'#3E73FF',secondary:'#FF5D62',accent:'#FFCE48'},
  chess:{primary:'#8B65FF',secondary:'#57D5FF',accent:'#FFE05A'}, checkers:{primary:'#FF695B',secondary:'#65D7B2',accent:'#FFCC4D'},
  'memory-match':{primary:'#63CFFF',secondary:'#B69BFF',accent:'#FF8C7A'}, 'whack-a-mole':{primary:'#FFB92E',secondary:'#FF6B63',accent:'#63D8B0'},
  'word-guess':{primary:'#55D17B',secondary:'#7D7AFF',accent:'#FFE169'}, hangman:{primary:'#FF7C62',secondary:'#75D6FF',accent:'#FFE269'},
  sudoku:{primary:'#56D6C0',secondary:'#7A86FF',accent:'#FFD95D'}, 'rock-paper-scissors':{primary:'#FF5F76',secondary:'#5DD6FF',accent:'#FFD95D'},
  'number-guess':{primary:'#FF72B5',secondary:'#A98AFF',accent:'#FFE05A'}, ludo:{primary:'#FF655D',secondary:'#54D3FF',accent:'#FFDB55'},
  'snakes-and-ladders':{primary:'#6CD26D',secondary:'#FF7C68',accent:'#FFD95B'}, 'trivia-quiz':{primary:'#9A79FF',secondary:'#61D8FF',accent:'#FFCF58'},
  'typing-test':{primary:'#5F8FFF',secondary:'#FF7E70',accent:'#FFE05B'}, 'reaction-time':{primary:'#FF9F43',secondary:'#58D5FF',accent:'#FF5D70'},
  'bubble-shooter':{primary:'#FF70A5',secondary:'#6FCFFF',accent:'#FFE05B'}, 'target-hitter':{primary:'#FF785E',secondary:'#6D82FF',accent:'#FFD957'}
};

// Game components are lazy-loaded so each game ships in its own chunk.
// If a chunk is missing (an open tab after a new deploy), reload once to pick up the new build.
function lazyGame<K extends string>(
  load: () => Promise<Record<K, React.ComponentType<any>>>,
  name: K
) {
  return lazy(() =>
    load()
      .then((m) => {
        sessionStorage.removeItem('gv-chunk-reload');
        return { default: m[name] };
      })
      .catch((err) => {
        if (!sessionStorage.getItem('gv-chunk-reload')) {
          sessionStorage.setItem('gv-chunk-reload', '1');
          window.location.reload();
        }
        throw err;
      })
  );
}

const SnakeGame = lazyGame(() => import('./components/games/SnakeGame'), 'SnakeGame');
const Game2048 = lazyGame(() => import('./components/games/Game2048'), 'Game2048');
const TicTacToeGame = lazyGame(() => import('./components/games/TicTacToeGame'), 'TicTacToeGame');
const ConnectFourGame = lazyGame(() => import('./components/games/ConnectFourGame'), 'ConnectFourGame');
const ChessGame = lazyGame(() => import('./components/games/ChessGame'), 'ChessGame');
const CheckersGame = lazyGame(() => import('./components/games/CheckersGame'), 'CheckersGame');
const MemoryMatchGame = lazyGame(() => import('./components/games/MemoryMatchGame'), 'MemoryMatchGame');
const WhackAMoleGame = lazyGame(() => import('./components/games/WhackAMoleGame'), 'WhackAMoleGame');
const WordGuessGame = lazyGame(() => import('./components/games/WordGuessGame'), 'WordGuessGame');
const HangmanGame = lazyGame(() => import('./components/games/HangmanGame'), 'HangmanGame');
const SudokuGame = lazyGame(() => import('./components/games/SudokuGame'), 'SudokuGame');
const RockPaperScissorsGame = lazyGame(() => import('./components/games/RockPaperScissorsGame'), 'RockPaperScissorsGame');
const NumberGuessGame = lazyGame(() => import('./components/games/NumberGuessGame'), 'NumberGuessGame');
const LudoGame = lazyGame(() => import('./components/games/LudoGame'), 'LudoGame');
const SnakesAndLaddersGame = lazyGame(() => import('./components/games/SnakesAndLaddersGame'), 'SnakesAndLaddersGame');
const TriviaQuizGame = lazyGame(() => import('./components/games/TriviaQuizGame'), 'TriviaQuizGame');
const TypingTestGame = lazyGame(() => import('./components/games/TypingTestGame'), 'TypingTestGame');
const ReactionTimeGame = lazyGame(() => import('./components/games/ReactionTimeGame'), 'ReactionTimeGame');
const BubbleShooterGame = lazyGame(() => import('./components/games/BubbleShooterGame'), 'BubbleShooterGame');
const ArcheryTargetGame = lazyGame(() => import('./components/games/ArcheryTargetGame'), 'ArcheryTargetGame');

export default function App() {
  const [activeGame, setActiveGame] = useState<GameItem | null>(null);
  const [stats, setStats] = useState<UserStats>(() => storage.getStats());
  const [settings, setSettings] = useState<AppSettings>(() => storage.getSettings());
  const [favorites, setFavorites] = useState<string[]>(() => storage.getFavorites());
  const [syncState, setSyncState] = useState<SyncState>({
    online: navigator.onLine,
    pending: 0,
    syncing: false,
    configured: true,
  });
  const activeCloudSession = useRef<{ id: string; startedAtMs: number; ended: boolean } | null>(null);

  // Starts an anonymous cloud session for one round of a game.
  const beginCloudSession = useCallback((gameTitle: string) => {
    const session = { id: '', startedAtMs: Date.now(), ended: false };
    activeCloudSession.current = session;
    void startGameSession(gameTitle).then((id) => {
      session.id = id;
      // The round may already have finished while the ID was resolving.
      if (session.ended) void endGameSession(id, session.startedAtMs);
    });
  }, []);

  // Anonymous, privacy-preserving usage tracking. Personal game data remains local.
  useEffect(() => {
    const cleanupTracking = initializeAnonymousTracking();
    const unsubscribe = subscribeToSyncState(setSyncState);

    const activityTimer = window.setInterval(() => {
      void touchAppSession();
    }, 60_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void touchAppSession();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cleanupTracking();
      unsubscribe();
      window.clearInterval(activityTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Register service worker for offline PWA functionality
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then(() => console.log('GameVerse Service Worker registered'))
          .catch((err) => console.log('SW registration error:', err));
      });
    }
  }, []);

  // Synchronize audio engine with user settings
  useEffect(() => {
    sound.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleSelectGame = (game: GameItem) => {
    // One local play increment per game launch.
    storage.recordGamePlay(game.id);
    setStats(storage.getStats());

    beginCloudSession(game.title);

    setActiveGame(game);
    void touchAppSession();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const finishActiveCloudSession = useCallback(() => {
    const session = activeCloudSession.current;
    if (!session || session.ended) return;
    session.ended = true;
    // If the ID is still resolving, beginCloudSession ends the session once it arrives.
    if (session.id) void endGameSession(session.id, session.startedAtMs);
  }, []);

  // A new round after game over counts as a new cloud session. Restarting mid-round
  // keeps the current session, since the player never left that sitting.
  const handleRestart = useCallback(() => {
    if (!activeGame || !activeCloudSession.current?.ended) return;
    beginCloudSession(activeGame.title);
    void touchAppSession();
  }, [activeGame, beginCloudSession]);

  const gameSessionContext = React.useMemo(() => ({ onRestart: handleRestart }), [handleRestart]);

  const handleBackToHome = () => {
    finishActiveCloudSession();
    sound.playTap();
    setActiveGame(null);
    void touchAppSession();
  };

  const handleToggleFavorite = (gameId: string) => {
    const updated = storage.toggleFavorite(gameId);
    setFavorites(updated);
  };

  const handleToggleSound = () => {
    const newEnabled = !settings.soundEnabled;
    const updated = { ...settings, soundEnabled: newEnabled };
    storage.saveSettings(updated);
    setSettings(updated);
    sound.setEnabled(newEnabled);
    if (newEnabled) {
      sound.playPop();
    }
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    storage.saveSettings(updated);
    setSettings(updated);
  };

  const handleResetStats = () => {
    const fresh = storage.resetStats();
    setStats(fresh);
    sound.playPop();
  };

  const handleGameOver = useCallback(
    (score: number, isWin: boolean) => {
      if (!activeGame) return;
      // Game completion updates the local personal record without adding a second play.
      storage.recordScore(activeGame.id, score, isWin);
      setStats(storage.getStats());
      finishActiveCloudSession();
      void touchAppSession();
    },
    [activeGame, finishActiveCloudSession]
  );

  // Render individual active game
  const renderGameContent = () => {
    if (!activeGame) return null;

    const highScore = stats.highScores[activeGame.id] || 0;
    const commonProps = {
      game: activeGame,
      highScore,
      onGameOver: handleGameOver,
      onBack: handleBackToHome,
      soundEnabled: settings.soundEnabled,
      onToggleSound: handleToggleSound,
    };

    switch (activeGame.id) {
      case 'snake':
        return <SnakeGame {...commonProps} />;
      case 'game-2048':
        return <Game2048 {...commonProps} />;
      case 'tictactoe':
        return <TicTacToeGame {...commonProps} />;
      case 'connect-four':
        return <ConnectFourGame {...commonProps} />;
      case 'chess':
        return <ChessGame {...commonProps} />;
      case 'checkers':
        return <CheckersGame {...commonProps} />;
      case 'memory-match':
        return <MemoryMatchGame {...commonProps} />;
      case 'whack-a-mole':
        return <WhackAMoleGame {...commonProps} />;
      case 'word-guess':
        return <WordGuessGame {...commonProps} />;
      case 'hangman':
        return <HangmanGame {...commonProps} />;
      case 'sudoku':
        return <SudokuGame {...commonProps} />;
      case 'rock-paper-scissors':
        return <RockPaperScissorsGame {...commonProps} />;
      case 'number-guess':
        return <NumberGuessGame {...commonProps} />;
      case 'ludo':
        return <LudoGame {...commonProps} />;
      case 'snakes-and-ladders':
        return <SnakesAndLaddersGame {...commonProps} />;
      case 'trivia-quiz':
        return <TriviaQuizGame {...commonProps} />;
      case 'typing-test':
        return <TypingTestGame {...commonProps} />;
      case 'reaction-time':
        return <ReactionTimeGame {...commonProps} />;
      case 'bubble-shooter':
        return <BubbleShooterGame {...commonProps} />;
      case 'target-hitter':
        return <ArcheryTargetGame {...commonProps} />;
      default:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <h2 className="text-xl font-bold text-white">Game Not Found</h2>
            <button
              onClick={handleBackToHome}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold"
            >
              Return Home
            </button>
          </div>
        );
    }
  };

  return (
    <div className={activeGame ? "gameverse-game-root" : "gameverse-root"} style={activeGame ? ({ '--game-primary': (GAME_THEME_COLORS[activeGame.id] || {primary:'#FF4F8B'}).primary, '--game-secondary': (GAME_THEME_COLORS[activeGame.id] || {secondary:'#67D8FF'}).secondary, '--game-accent': (GAME_THEME_COLORS[activeGame.id] || {accent:'#FFE45C'}).accent } as React.CSSProperties) : undefined}>
      {/* Sync, offline queue and activity tracking continue silently in the background. */}
      {activeGame ? (
        <GameSessionContext.Provider value={gameSessionContext}>
          <Suspense fallback={<div className="flex flex-col min-h-screen gv-game-shell" aria-busy="true" />}>
            {renderGameContent()}
          </Suspense>
          <GameInstructions gameId={activeGame.id} gameName={activeGame.name} />
        </GameSessionContext.Provider>
      ) : (
        <Home
          games={GAMES_LIST}
          stats={stats}
          settings={settings}
          favorites={favorites}
          onSelectGame={handleSelectGame}
          onToggleFavorite={handleToggleFavorite}
          onToggleSound={handleToggleSound}
          onUpdateSettings={handleUpdateSettings}
          onResetStats={handleResetStats}
        />
      )}
    </div>
  );
}
