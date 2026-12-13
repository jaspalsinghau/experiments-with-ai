export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface TimerSnapshot {
  status: TimerStatus;
  durationSec: number | null;
  remainingMs: number | null;
  elapsedMs: number;
  fadeOutSec: number;
  fadeTriggered: boolean;
}

export interface SessionTimerCallbacks {
  onTick?: (snapshot: TimerSnapshot) => void;
  onScheduleFadeOut?: (fadeDurationSec: number) => void;
  onCancelFadeOut?: () => void;
  onComplete?: () => void;
}

const TICK_INTERVAL_MS = 200;

/**
 * Drift-free session timer anchored to `performance.now()` deadlines.
 * Triggers end-of-session fade-out once when `remainingMs <= fadeOutSec * 1000`
 * and cleanly supports pause/resume and adding time mid-fade.
 */
export class SessionTimer {
  private readonly callbacks: SessionTimerCallbacks;
  private readonly now: () => number;

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private status: TimerStatus = 'idle';
  private durationSec: number | null = null;
  private fadeOutSec = 15;
  private remainingMs: number | null = null;
  private elapsedMs = 0;
  private elapsedPriorPauseMs = 0;
  private startedAtMs = 0;
  private endTimeMs: number | null = null;
  private fadeTriggered = false;

  constructor(callbacks: SessionTimerCallbacks = {}, now: () => number = () => performance.now()) {
    this.callbacks = callbacks;
    this.now = now;
  }

  start(durationSec: number | null, fadeOutSec = 15): void {
    this.clearInterval();
    this.durationSec = durationSec;
    this.fadeOutSec = Math.max(0, fadeOutSec);
    this.fadeTriggered = false;
    this.elapsedPriorPauseMs = 0;
    this.elapsedMs = 0;
    this.startedAtMs = this.now();

    if (durationSec !== null) {
      const totalMs = Math.max(0, durationSec * 1000);
      this.remainingMs = totalMs;
      this.endTimeMs = this.startedAtMs + totalMs;
    } else {
      this.remainingMs = null;
      this.endTimeMs = null;
    }

    this.status = 'running';

    if (this.remainingMs === 0) {
      this.status = 'completed';
      this.emitTick();
      this.callbacks.onComplete?.();
      return;
    }

    this.maybeTriggerFadeOut();
    this.emitTick();
    this.intervalId = setInterval(() => this.tick(), TICK_INTERVAL_MS);
  }

  pause(): void {
    if (this.status !== 'running') return;
    this.syncCounters();
    this.clearInterval();

    if (this.fadeTriggered) {
      this.fadeTriggered = false;
      this.callbacks.onCancelFadeOut?.();
    }

    this.elapsedPriorPauseMs = this.elapsedMs;
    this.status = 'paused';
    this.emitTick();
  }

  resume(): void {
    if (this.status !== 'paused') return;
    this.startedAtMs = this.now();
    if (this.remainingMs !== null) {
      this.endTimeMs = this.startedAtMs + this.remainingMs;
    }
    this.status = 'running';
    this.maybeTriggerFadeOut();
    this.emitTick();
    this.intervalId = setInterval(() => this.tick(), TICK_INTERVAL_MS);
  }

  addTimeSec(extraSec: number): void {
    if (
      (this.status !== 'running' && this.status !== 'paused') ||
      this.durationSec === null ||
      this.remainingMs === null ||
      extraSec <= 0
    ) {
      return;
    }

    if (this.status === 'running') {
      this.syncCounters();
    }

    const deltaMs = extraSec * 1000;
    this.durationSec += extraSec;
    this.remainingMs += deltaMs;
    if (this.endTimeMs !== null) {
      this.endTimeMs += deltaMs;
    }

    if (this.fadeTriggered && this.remainingMs > this.fadeOutSec * 1000) {
      this.fadeTriggered = false;
      this.callbacks.onCancelFadeOut?.();
    }

    this.emitTick();
  }

  setFadeOutSec(fadeOutSec: number): void {
    this.fadeOutSec = Math.max(0, fadeOutSec);
  }

  stop(): void {
    this.clearInterval();
    this.status = 'idle';
    this.durationSec = null;
    this.remainingMs = null;
    this.elapsedMs = 0;
    this.elapsedPriorPauseMs = 0;
    this.endTimeMs = null;
    this.fadeTriggered = false;
    this.emitTick();
  }

  getSnapshot(): TimerSnapshot {
    return {
      status: this.status,
      durationSec: this.durationSec,
      remainingMs: this.remainingMs,
      elapsedMs: this.elapsedMs,
      fadeOutSec: this.fadeOutSec,
      fadeTriggered: this.fadeTriggered,
    };
  }

  private tick(): void {
    if (this.status !== 'running') return;
    this.syncCounters();

    if (this.remainingMs !== null && this.remainingMs <= 0) {
      this.remainingMs = 0;
      this.status = 'completed';
      this.clearInterval();
      this.emitTick();
      this.callbacks.onComplete?.();
      return;
    }

    this.maybeTriggerFadeOut();
    this.emitTick();
  }

  private syncCounters(): void {
    const current = this.now();
    if (this.durationSec === null || this.endTimeMs === null) {
      this.elapsedMs = Math.max(0, this.elapsedPriorPauseMs + (current - this.startedAtMs));
      this.remainingMs = null;
      return;
    }

    const totalMs = Math.max(0, this.durationSec * 1000);
    this.remainingMs = Math.max(0, this.endTimeMs - current);
    this.elapsedMs = Math.max(0, totalMs - this.remainingMs);
  }

  private maybeTriggerFadeOut(): void {
    if (
      this.fadeTriggered ||
      this.fadeOutSec <= 0 ||
      this.remainingMs === null ||
      this.remainingMs <= 0
    ) {
      return;
    }

    if (this.remainingMs <= this.fadeOutSec * 1000) {
      this.fadeTriggered = true;
      const effectiveFadeSec = Math.min(this.fadeOutSec, this.remainingMs / 1000);
      this.callbacks.onScheduleFadeOut?.(effectiveFadeSec);
    }
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private emitTick(): void {
    this.callbacks.onTick?.(this.getSnapshot());
  }
}
