import { describe, expect, it } from 'vitest';
import { getRemainingHeliumAfterRocketLaunch } from '../../src/gameflow/RocketHelium';

describe('rocket helium cost', () => {
  it('deducts the configured balloon cost from the available resource balance', () => {
    expect(getRemainingHeliumAfterRocketLaunch(5, 3)).toBe(2);
    expect(getRemainingHeliumAfterRocketLaunch(3, 3)).toBe(0);
  });

  it('does not allow a launch when the player has fewer balloons than required', () => {
    expect(getRemainingHeliumAfterRocketLaunch(2, 3)).toBeNull();
  });

  it('normalizes resource balances to non-negative whole balloon counts', () => {
    expect(getRemainingHeliumAfterRocketLaunch(-2, 3)).toBeNull();
    expect(getRemainingHeliumAfterRocketLaunch(4.9, 3)).toBe(1);
  });
});
