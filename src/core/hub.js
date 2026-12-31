// Shared registry of every module's top-level bindings.
//
// Modules import earlier modules directly. A reference to a module that
// loads later, and any
// write to another module's binding goes through the hub instead. Each
// entry is a live getter/setter, so `hub.x = 1` updates the owner's `let x`.
export const hub = Object.create(null);

// What some missions keep an eye on, once per frame that is drawn. It sleeps when
// the game does, in menus and in a hidden tab.
export const looks = [];

const debug = import.meta.env.DEV || /[?&]debug\b/.test(location.search);

export function register(bindings) {
  const descriptors = Object.getOwnPropertyDescriptors(bindings);
  Object.defineProperties(hub, descriptors);
  // Tests and the console can read bindings as globals in debug sessions.
  if (debug) for (const name in descriptors) {
    try {
      Object.defineProperty(globalThis, name, {
        configurable: true,
        get: () => hub[name],
        set: v => { hub[name] = v }
      });
    } catch { /* Non-configurable window property such as `top`. */ }
  }
}

globalThis.algeciras = hub;
