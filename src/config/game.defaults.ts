import type { GameConfig } from './config.types';

export const GAME_DEFAULTS: GameConfig = {
  width: 1280,
  height: 720,
  backgroundColor: '#18212f',
  levelIds: ['level-001', 'physics-sandbox'],
  initialLevelId: 'level-001',
  sandboxLevelId: 'physics-sandbox',
};
