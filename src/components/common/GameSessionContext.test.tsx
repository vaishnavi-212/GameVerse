import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GameSessionContext } from './GameSessionContext';
import { GameOverModal } from './GameOverModal';
import { GameContainer } from './GameContainer';
import { GAMES_LIST } from '../../data/gamesList';

vi.mock('canvas-confetti', () => ({ default: () => {} }));

describe('restart reporting', () => {
  it('Play Again reports the restart before resetting the game', () => {
    const calls: string[] = [];
    render(
      <GameSessionContext.Provider value={{ onRestart: () => calls.push('session') }}>
        <GameOverModal isOpen isWin={false} onPlayAgain={() => calls.push('game')} onHome={() => {}} />
      </GameSessionContext.Provider>
    );
    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(calls).toEqual(['session', 'game']);
  });

  it('the header restart button reports the restart', () => {
    const onRestart = vi.fn();
    const gameRestart = vi.fn();
    render(
      <GameSessionContext.Provider value={{ onRestart }}>
        <GameContainer game={GAMES_LIST[0]} onBack={() => {}} onRestart={gameRestart} soundEnabled={false} onToggleSound={() => {}}>
          <div />
        </GameContainer>
      </GameSessionContext.Provider>
    );
    fireEvent.click(screen.getByTitle('Restart Game'));
    expect(onRestart).toHaveBeenCalledOnce();
    expect(gameRestart).toHaveBeenCalledOnce();
  });

  it('works without a provider', () => {
    render(<GameOverModal isOpen isWin={false} onPlayAgain={() => {}} onHome={() => {}} />);
    expect(() => fireEvent.click(screen.getByRole('button', { name: /play again/i }))).not.toThrow();
  });
});
