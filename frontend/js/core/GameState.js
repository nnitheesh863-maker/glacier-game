import { GAME_STATES } from '../utils/Constants.js';

/**
 * Finite state machine tracking high-level game screens and transitions.
 */
export class GameState {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.current = GAME_STATES.BOOT;
    this.previous = null;
  }

  set(nextState, data = {}) {
    if (this.current === nextState && !data.force) return;
    this.previous = this.current;
    this.current = nextState;
    this.eventBus.emit('state:changed', {
      previous: this.previous,
      current: this.current,
      data,
    });
  }

  is(state) {
    return this.current === state;
  }
}
