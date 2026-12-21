/**
 * Haptic feedback service using navigator.vibrate
 */

class HapticsEngine {
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public tap() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(12);
    } catch {
      // ignore
    }
  }

  public pick() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(18);
    } catch {
      // ignore
    }
  }

  public drop() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(25);
    } catch {
      // ignore
    }
  }

  public win() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate([30, 60, 30, 60, 45]);
    } catch {
      // ignore
    }
  }

  public invalid() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate([15, 40, 15]);
    } catch {
      // ignore
    }
  }
}

export const haptics = new HapticsEngine();
