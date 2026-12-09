import React, { lazy } from 'react';
import { GameItem } from '../types';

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

const SnakeGame = lazyGame(() => import('./games/SnakeGame'), 'SnakeGame');
const Game2048 = lazyGame(() => import('./games/Game2048'), 'Game2048');
const TicTacToeGame = lazyGame(() => import('./games/TicTacToeGame'), 'TicTacToeGame');
const ConnectFourGame = lazyGame(() => import('./games/ConnectFourGame'), 'ConnectFourGame');
const ChessGame = lazyGame(() => import('./games/ChessGame'), 'ChessGame');
const CheckersGame = lazyGame(() => import('./games/CheckersGame'), 'CheckersGame');
const MemoryMatchGame = lazyGame(() => import('./games/MemoryMatchGame'), 'MemoryMatchGame');
const WhackAMoleGame = lazyGame(() => import('./games/WhackAMoleGame'), 'WhackAMoleGame');
const WordGuessGame = lazyGame(() => import('./games/WordGuessGame'), 'WordGuessGame');
const HangmanGame = lazyGame(() => import('./games/HangmanGame'), 'HangmanGame');
const SudokuGame = lazyGame(() => import('./games/SudokuGame'), 'SudokuGame');
const RockPaperScissorsGame = lazyGame(() => import('./games/RockPaperScissorsGame'), 'RockPaperScissorsGame');
const NumberGuessGame = lazyGame(() => import('./games/NumberGuessGame'), 'NumberGuessGame');
const LudoGame = lazyGame(() => import('./games/LudoGame'), 'LudoGame');
const SnakesAndLaddersGame = lazyGame(() => import('./games/SnakesAndLaddersGame'), 'SnakesAndLaddersGame');
const TriviaQuizGame = lazyGame(() => import('./games/TriviaQuizGame'), 'TriviaQuizGame');
const TypingTestGame = lazyGame(() => import('./games/TypingTestGame'), 'TypingTestGame');
const ReactionTimeGame = lazyGame(() => import('./games/ReactionTimeGame'), 'ReactionTimeGame');
const BubbleShooterGame = lazyGame(() => import('./games/BubbleShooterGame'), 'BubbleShooterGame');
const ArcheryTargetGame = lazyGame(() => import('./games/ArcheryTargetGame'), 'ArcheryTargetGame');

export interface GameRendererProps {
  game: GameItem;
  highScore: number;
  onGameOver: (score: number, isWin: boolean) => void;
  onBack: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

/** Maps a game ID to its (lazy-loaded) component. Render inside <Suspense>. */
export const GameRenderer: React.FC<GameRendererProps> = (commonProps) => {
  const { game, onBack } = commonProps;
switch (game.id) {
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
            onClick={onBack}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold"
          >
            Return Home
          </button>
        </div>
      );
  }
};
