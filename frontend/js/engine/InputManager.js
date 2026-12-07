/**
 * Unified keyboard and pointer-touch input state tracker with edge-triggered buffers.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.touchState = {
      left: false,
      right: false,
      jump: false,
      flash: false,
    };
    this._touchJustPressed = new Set();

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        // Allow typing in input fields
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      if (document.activeElement?.tagName === 'INPUT') return;
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.justPressed.clear();
      Object.keys(this.touchState).forEach((k) => {
        this.touchState[k] = false;
      });
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  bindTouchButton(btn, action) {
    const start = (e) => {
      e.preventDefault();
      if (!this.touchState[action]) {
        this._touchJustPressed.add(action);
      }
      this.touchState[action] = true;
    };
    const end = (e) => {
      e.preventDefault();
      this.touchState[action] = false;
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('pointerleave', end);
  }

  isLeft() {
    return this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchState.left;
  }

  isRight() {
    return this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchState.right;
  }

  isSprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  isJumpHeld() {
    return (
      this.keys.has('Space') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp') ||
      this.touchState.jump
    );
  }

  wasJumpPressed() {
    return (
      this.justPressed.has('Space') ||
      this.justPressed.has('KeyW') ||
      this.justPressed.has('ArrowUp') ||
      this._touchJustPressed.has('jump')
    );
  }

  wasFlashPressed() {
    return this.justPressed.has('KeyF') || this._touchJustPressed.has('flash');
  }

  wasInteractPressed() {
    return this.justPressed.has('KeyE');
  }

  wasRestartPressed() {
    return this.justPressed.has('KeyR');
  }

  wasPausePressed() {
    return this.justPressed.has('Escape') || this.justPressed.has('KeyP');
  }

  wasMutePressed() {
    return this.justPressed.has('KeyM');
  }

  endFrame() {
    this.justPressed.clear();
    this._touchJustPressed.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
