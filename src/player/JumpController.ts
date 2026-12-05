import type { PhysicsConfig } from '../config/config.types';
import { clamp, lerp } from '../utils/MathUtils';
import type { IPhysicsBody } from '../physics/IPhysicsBody';
import type { Vector2 } from '../physics/PhysicsTypes';
import type { BallState } from './BallModel';

const SLOPE_NORMAL_JUMP_MIN_ANGLE_DEGREES = 40;
const SLOPE_NORMAL_JUMP_MAX_ANGLE_DEGREES = 85;
const SLOPE_NORMAL_JUMP_MIN_SPEED_MULTIPLIER = 0.58;

export class JumpController {
  private launchAtMs: number | null = null;
  private launchStrength = 0.5;
  private launchSupportNormal: Vector2 | null = null;
  private launchSupportVelocity: Vector2 | null = null;

  constructor(private readonly config: PhysicsConfig, private readonly state: BallState) {}

  requestJump(
    strength: number,
    nowMs: number,
    supportNormal: Vector2 | null = null,
    supportVelocity: Vector2 | null = null,
  ): void {
    if (this.launchAtMs !== null) return;
    const withinCoyote = nowMs - this.state.lastGroundedAtMs <= this.config.jump.coyoteTimeMs;
    if (this.state.grounded || withinCoyote) {
      this.scheduleLaunch(strength, nowMs, supportNormal, supportVelocity);
      return;
    }
    this.state.pendingJumpUntilMs = nowMs + this.config.jump.bufferTimeMs;
    this.state.pendingJumpStrength = clamp(strength, 0, 1);
  }

  updateBeforePhysics(nowMs: number, body: IPhysicsBody): boolean {
    if (this.launchAtMs === null || nowMs < this.launchAtMs) return false;
    const multiplier = lerp(
      this.config.jump.minStrengthMultiplier,
      this.config.jump.maxStrengthMultiplier,
      clamp(this.launchStrength, 0, 1),
    );
    const current = body.getSnapshot().velocity;
    const supportVelocity = this.launchSupportVelocity ?? { x: 0, y: 0 };
    const relativeCurrent = {
      x: current.x - supportVelocity.x,
      y: current.y - supportVelocity.y,
    };
    const launchSpeed = this.config.jump.baseVelocity * multiplier;
    const relativeLaunch = this.getLaunchVelocity(launchSpeed, relativeCurrent);
    body.setVelocity({
      x: relativeLaunch.x + supportVelocity.x,
      y: relativeLaunch.y + supportVelocity.y,
    });
    body.setAwake();
    this.state.grounded = false;
    this.state.takeoffAtMs = nowMs;
    this.state.airBoostAvailable = true;
    this.state.airBoostUsed = false;
    this.state.pendingJumpUntilMs = null;
    this.launchAtMs = null;
    this.launchSupportNormal = null;
    this.launchSupportVelocity = null;
    return true;
  }

  onLanding(
    nowMs: number,
    supportNormal: Vector2 | null = null,
    supportVelocity: Vector2 | null = null,
  ): void {
    this.state.lastGroundedAtMs = nowMs;
    this.state.airBoostAvailable = false;
    this.state.airBoostUsed = false;
    this.state.takeoffAtMs = null;
    if (this.state.pendingJumpUntilMs !== null && this.state.pendingJumpUntilMs >= nowMs) {
      this.scheduleLaunch(this.state.pendingJumpStrength, nowMs, supportNormal, supportVelocity);
      this.state.pendingJumpUntilMs = null;
      this.state.pendingJumpStrength = 0.5;
    } else if (this.state.pendingJumpUntilMs !== null) {
      this.state.pendingJumpUntilMs = null;
      this.state.pendingJumpStrength = 0.5;
    }
  }

  reset(): void {
    this.launchAtMs = null;
    this.launchStrength = 0.5;
    this.launchSupportNormal = null;
    this.launchSupportVelocity = null;
    this.state.pendingJumpUntilMs = null;
    this.state.pendingJumpStrength = 0.5;
    this.state.takeoffAtMs = null;
    this.state.airBoostAvailable = false;
    this.state.airBoostUsed = false;
  }

  private scheduleLaunch(
    strength: number,
    nowMs: number,
    supportNormal: Vector2 | null,
    supportVelocity: Vector2 | null,
  ): void {
    this.launchStrength = clamp(strength, 0, 1);
    this.launchSupportNormal = supportNormal ? { ...supportNormal } : null;
    this.launchSupportVelocity = supportVelocity ? { ...supportVelocity } : null;
    this.launchAtMs = nowMs + this.config.jump.anticipationMs;
  }

  private getLaunchVelocity(baseSpeed: number, currentVelocity: Vector2): Vector2 {
    const normal = this.launchSupportNormal;
    if (!normal || normal.y >= 0) return { x: currentVelocity.x, y: -baseSpeed };

    const normalLength = Math.hypot(normal.x, normal.y);
    if (normalLength < 1e-6) return { x: currentVelocity.x, y: -baseSpeed };
    const nx = normal.x / normalLength;
    const ny = normal.y / normalLength;
    const slopeAngleDegrees = Math.acos(clamp(-ny, -1, 1)) * 180 / Math.PI;
    if (slopeAngleDegrees < SLOPE_NORMAL_JUMP_MIN_ANGLE_DEGREES) {
      return { x: currentVelocity.x, y: -baseSpeed };
    }

    const slopeProgress = clamp(
      (slopeAngleDegrees - SLOPE_NORMAL_JUMP_MIN_ANGLE_DEGREES)
        / (SLOPE_NORMAL_JUMP_MAX_ANGLE_DEGREES - SLOPE_NORMAL_JUMP_MIN_ANGLE_DEGREES),
      0,
      1,
    );
    const slopeStrength = 1 - slopeProgress * (1 - SLOPE_NORMAL_JUMP_MIN_SPEED_MULTIPLIER);
    const speed = baseSpeed * slopeStrength;
    return { x: nx * speed, y: ny * speed };
  }
}
