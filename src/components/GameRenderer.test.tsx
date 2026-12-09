import React, { Suspense } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GAMES_LIST } from '../data/gamesList';
import { GameRenderer } from './GameRenderer';

describe('GameRenderer smoke test', () => {
  it('has games to test', () => {
    expect(GAMES_LIST.length).toBeGreaterThan(0);
  });

  it.each(GAMES_LIST.map((g) => [g.id, g] as const))('renders %s without crashing', async (_id, game) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <Suspense fallback={<div>loading</div>}>
        <GameRenderer
          game={game}
          highScore={0}
          onGameOver={() => {}}
          onBack={() => {}}
          soundEnabled={false}
          onToggleSound={() => {}}
        />
      </Suspense>
    );

    // Every game renders inside GameContainer, whose header shows the game title.
    const heading = await screen.findByRole('heading', { level: 1, name: new RegExp(escapeRegExp(game.title)) });
    expect(heading).toBeTruthy();
    expect(screen.queryByText('Game Not Found')).toBeNull();

    const reactErrors = errors.mock.calls.filter((args) => String(args[0]).match(/error|uncaught/i));
    errors.mockRestore();
    expect(reactErrors).toEqual([]);
  });
});

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
