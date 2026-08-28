/** Minimal pub/sub store. Deliberately tiny — this app has ~2 pieces of
 * cross-page state (active instance, cached capabilities), not enough
 * to justify a state-management library. */
class Store {
  constructor(initial) {
    this._state = { ...initial };
    this._listeners = new Set();
  }

  get(key) {
    return this._state[key];
  }

  set(key, value) {
    this._state[key] = value;
    this._listeners.forEach((fn) => fn(this._state, key));
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }
}

export const state = new Store({
  instances: [],
  activeInstanceId: null,
  capabilities: null,
});

export function activeInstance() {
  const id = state.get('activeInstanceId');
  if (!id) return null;
  return (state.get('instances') || []).find((i) => i.id === id) || null;
}
