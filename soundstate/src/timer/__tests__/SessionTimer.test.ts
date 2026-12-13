import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionTimer } from '../SessionTimer';

describe('SessionTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('fires fade-out callback exactly once when remaining <= fadeDuration and completes cleanly at 0', () => {
    const onScheduleFadeOut = vi.fn();
    const onComplete = vi.fn();
    const ticks: number[] = [];

    const timer = new SessionTimer({
      onTick: (snap) => {
        if (snap.remainingMs !== null) ticks.push(snap.remainingMs);
      },
      onScheduleFadeOut,
      onComplete,
    });

    timer.start(60, 15);
    expect(onScheduleFadeOut).not.toHaveBeenCalled();

    // Advance 44.8s -> 15.2s remaining (not yet <= 15s)
    vi.advanceTimersByTime(44_800);
    expect(onScheduleFadeOut).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();

    // Advance 400ms (crossing 45.0s tick -> 15.0s remaining <= 15s) -> triggers fade-out once
    vi.advanceTimersByTime(400);
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(1);
    expect(onScheduleFadeOut.mock.calls[0]?.[0]).toBeCloseTo(15, 2);

    // Advance another 10s -> still triggered only once
    vi.advanceTimersByTime(10_000);
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();

    // Advance past 60s -> completes cleanly at 0
    vi.advanceTimersByTime(5_000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(timer.getSnapshot().status).toBe('completed');
    expect(timer.getSnapshot().remainingMs).toBe(0);
    expect(ticks[ticks.length - 1]).toBe(0);
  });

  it('handles pause and resume without drift and cancels/re-arms fade-out when paused mid-fade', () => {
    const onScheduleFadeOut = vi.fn();
    const onCancelFadeOut = vi.fn();
    const onComplete = vi.fn();

    const timer = new SessionTimer({
      onScheduleFadeOut,
      onCancelFadeOut,
      onComplete,
    });

    timer.start(30, 10);

    // Advance 15s -> 15s left
    vi.advanceTimersByTime(15_000);
    expect(timer.getSnapshot().remainingMs).toBe(15_000);

    // Pause for 60s -> remaining time should stay frozen at 15s
    timer.pause();
    vi.advanceTimersByTime(60_000);
    expect(timer.getSnapshot().status).toBe('paused');
    expect(timer.getSnapshot().remainingMs).toBe(15_000);
    expect(onCancelFadeOut).not.toHaveBeenCalled();

    // Resume and advance 6s -> 9s left -> triggers fade-out
    timer.resume();
    vi.advanceTimersByTime(6_000);
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(1);

    // Pause mid-fade -> calls cancelFadeOut
    timer.pause();
    expect(onCancelFadeOut).toHaveBeenCalledTimes(1);
    expect(timer.getSnapshot().fadeTriggered).toBe(false);

    // Resume -> re-arms fade-out for remaining 9s, then completes at 0
    timer.resume();
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(9_200);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('cancels fade-out when adding time pushes remaining above fadeDuration', () => {
    const onScheduleFadeOut = vi.fn();
    const onCancelFadeOut = vi.fn();

    const timer = new SessionTimer({
      onScheduleFadeOut,
      onCancelFadeOut,
    });

    timer.start(20, 10);
    vi.advanceTimersByTime(12_000); // 8s remaining -> fade triggered
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(1);

    timer.addTimeSec(15); // 23s remaining > 10s -> cancels fade-out
    expect(onCancelFadeOut).toHaveBeenCalledTimes(1);
    expect(timer.getSnapshot().remainingMs).toBe(23_000);

    // Advance 14s -> 9s remaining -> triggers fade-out again
    vi.advanceTimersByTime(14_000);
    expect(onScheduleFadeOut).toHaveBeenCalledTimes(2);
  });

  it('supports infinite sessions without triggering fade-out or completion', () => {
    const onScheduleFadeOut = vi.fn();
    const onComplete = vi.fn();

    const timer = new SessionTimer({
      onScheduleFadeOut,
      onComplete,
    });

    timer.start(null, 15);
    vi.advanceTimersByTime(3_600_000); // 1 hour

    const snap = timer.getSnapshot();
    expect(snap.status).toBe('running');
    expect(snap.remainingMs).toBeNull();
    expect(snap.elapsedMs).toBe(3_600_000);
    expect(onScheduleFadeOut).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });
});
