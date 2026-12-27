import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const analytics = vi.hoisted(() => {
  let n = 0;
  return {
    startGameSession: vi.fn(async () => `session-${++n}`),
    endGameSession: vi.fn(async () => {}),
    initializeAnonymousTracking: vi.fn(() => () => {}),
    subscribeToSyncState: vi.fn(() => () => {}),
    touchAppSession: vi.fn(async () => {}),
    reset: () => { n = 0; },
  };
});
vi.mock('./utils/analytics', () => analytics);

// Home and the real games are covered elsewhere; here we only need a way to pick a
// game and to simulate a game reporting game over / restart.
vi.mock('./components/Home', () => ({
  Home: ({ games, onSelectGame }: { games: { id: string }[]; onSelectGame: (g: unknown) => void }) => (
    <button onClick={() => onSelectGame(games[0])}>pick game</button>
  ),
}));
vi.mock('./components/GameRenderer', async () => {
  const { useGameSession } = await import('./components/common/GameSessionContext');
  return {
    GameRenderer: ({ onGameOver }: { onGameOver: (score: number, win: boolean) => void }) => {
      const { onRestart } = useGameSession();
      return (
        <div>
          <button onClick={() => onGameOver(10, true)}>finish</button>
          <button onClick={onRestart}>restart</button>
        </div>
      );
    },
  };
});

import App from './App';

const flush = () => act(async () => { await Promise.resolve(); });

describe('App replay tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    analytics.reset();
  });

  it('starts a new cloud session when replaying after game over', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('pick game'));
    await flush();
    expect(analytics.startGameSession).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('finish'));
    await flush();
    expect(analytics.endGameSession).toHaveBeenCalledWith('session-1', expect.any(Number));

    fireEvent.click(screen.getByText('restart'));
    await flush();
    expect(analytics.startGameSession).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByText('finish'));
    await flush();
    expect(analytics.endGameSession).toHaveBeenLastCalledWith('session-2', expect.any(Number));
  });

  it('keeps the same session for a mid-round restart', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('pick game'));
    await flush();
    fireEvent.click(screen.getByText('restart'));
    await flush();
    expect(analytics.startGameSession).toHaveBeenCalledTimes(1);
    expect(analytics.endGameSession).not.toHaveBeenCalled();
  });

  it('ends a session even if game over arrives before its ID resolves', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('pick game'));
    fireEvent.click(screen.getByText('finish'));
    await flush();
    expect(analytics.endGameSession).toHaveBeenCalledWith('session-1', expect.any(Number));
  });
});
