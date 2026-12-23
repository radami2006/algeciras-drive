// The name under which a spoken line is kept: it changes only with its text.
export const lineKey = (who, text) => {
  let h = 0x811c9dc5;
  for (const c of who + '|' + text) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(36)
};
