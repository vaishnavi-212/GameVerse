import { describe, expect, it } from 'vitest';
import { storage, DEFAULT_STATS } from './storage';

describe('storage', () => {
  it('starts from default stats', () => {
    expect(storage.getStats()).toEqual(DEFAULT_STATS);
  });

  it('counts a launch as one play without touching wins or scores', () => {
    const stats = storage.recordGamePlay('snake');
    expect(stats.gamesPlayed).toBe(1);
    expect(stats.playCounts.snake).toBe(1);
    expect(stats.totalWins).toBe(0);
    expect(stats.highScores.snake).toBeUndefined();
  });

  it('keeps only the best score and counts wins', () => {
    storage.recordScore('snake', 40, false);
    storage.recordScore('snake', 25, true);
    const stats = storage.recordScore('snake', 60, true);
    expect(stats.highScores.snake).toBe(60);
    expect(stats.totalWins).toBe(2);
    // Recording a result must not add a second play.
    expect(stats.gamesPlayed).toBe(0);
  });

  it('toggles favourites on and off', () => {
    const start = storage.getFavorites();
    const added = storage.toggleFavorite('chess');
    expect(added).toContain('chess');
    expect(storage.toggleFavorite('chess')).toEqual(start.filter((id) => id !== 'chess'));
  });

  it('survives corrupted storage', () => {
    localStorage.setItem('gv_user_stats', '{not json');
    expect(storage.getStats()).toEqual(DEFAULT_STATS);
  });
});
