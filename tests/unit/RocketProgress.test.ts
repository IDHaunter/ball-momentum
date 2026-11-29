import { describe, expect, it } from 'vitest';
import { RocketProgress } from '../../src/gameflow/RocketProgress';

describe('RocketProgress', () => {
  it('starts with every configured rocket outstanding', () => {
    const progress = new RocketProgress(['rocket-a', 'rocket-b']);
    expect(progress.snapshot).toEqual({ completed: 0, total: 2, remaining: 2, complete: false });
  });

  it('counts each configured rocket launch only once', () => {
    const progress = new RocketProgress(['rocket-a', 'rocket-b']);
    expect(progress.launch('rocket-a')).toBe(true);
    expect(progress.launch('rocket-a')).toBe(false);
    expect(progress.launch('unknown')).toBe(false);
    expect(progress.isLaunched('rocket-a')).toBe(true);
    expect(progress.isLaunched('rocket-b')).toBe(false);
    expect(progress.snapshot).toEqual({ completed: 1, total: 2, remaining: 1, complete: false });
    expect(progress.launch('rocket-b')).toBe(true);
    expect(progress.snapshot).toEqual({ completed: 2, total: 2, remaining: 0, complete: true });
  });

  it('allows levels without rockets to complete normally', () => {
    expect(new RocketProgress().snapshot).toEqual({ completed: 0, total: 0, remaining: 0, complete: true });
  });
});
