// Kinds of step that only one act needs, kept out of play/story.js. Registered
// from play/actos/actoN.js:
//
// addStep('contar', {
//   enter(s, S, api) {},        as the step begins; S is its own state, empty each time
//   play(s, S, dt, api) {},     every frame until it calls api.next(gain) or api.fail(why)
//   aims(s, S, api) {},         where the light and the route point: [{x, z, r, over}]
// })
// S.prompt = [text, act]: what the action key does. S.note = text: the objective,
// instead of the step's own. S.left, S.limit: seconds, limit fails by itself.
// api: next, fail(code or a text), say(lines), there(s), hub, deed (deed.tags),
//   actors (people of `cast` on stage, {who, x, z, y, h}), car() the mission's
//   vehicle, aboard(), prop(kind, x, z, a, paint) and sendOff(car, points, v, then),
//   route(from, to), talking() whether somebody is speaking, aim() after changing aims.
export const steps = {};
export const addStep = (type, def) => { steps[type] = def };
