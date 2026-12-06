import type { GameState } from './GameState';

export interface GameEventMap {
  stateChanged: { state: GameState; previous: GameState };
  levelLoaded: { id: string; title: string };
  levelTimerChanged: { elapsedMs: number };
  checkpoint: { id: string };
  died: { reason: string };
  completed: {
    id: string;
    title: string;
    hasNext: boolean;
    chapterComplete: boolean;
    chapterTitle?: string;
    chapterOrder?: number;
    nextChapterTitle?: string;
    nextChapterOrder?: number;
  };
  error: { message: string };
  debugChanged: { enabled: boolean };
  boostChanged: { available: boolean; used: boolean };
  statuesChanged: { completed: number; total: number; remaining: number; complete: boolean };
  rocketsChanged: { completed: number; total: number; remaining: number; complete: boolean };
  resourcesChanged: { likes: number; helium: number };
  goalBlocked: { completed: number; total: number; remaining: number; complete: boolean };
  partyPopperTriggered: { id: string; direction: -1 | 1; speedBefore: number; speedAfter: number };
  pickupCollected: {
    id: string;
    type: 'poop';
    speedBoostPercent: number;
    spinBoostPercent: number;
    speedBefore: number;
    speedAfter: number;
    spinBefore: number;
    spinAfter: number;
    targetKind?: 'player' | 'bot';
    targetId?: string;
  };
}

type Listener<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<never>>>();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    const set = this.listeners.get(event) ?? new Set<Listener<never>>();
    set.add(listener as Listener<never>);
    this.listeners.set(event, set);
    return () => set.delete(listener as Listener<never>);
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      (listener as Listener<GameEventMap[K]>)(payload);
    }
  }

  clear(): void { this.listeners.clear(); }
}
