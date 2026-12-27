import { createContext, useContext } from 'react';

interface GameSessionContextValue {
  /** Called whenever a game starts a fresh round (header restart or "Play again"). */
  onRestart: () => void;
}

const noop = () => {};

export const GameSessionContext = createContext<GameSessionContextValue>({ onRestart: noop });

export const useGameSession = () => useContext(GameSessionContext);
