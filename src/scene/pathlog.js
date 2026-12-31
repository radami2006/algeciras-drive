// A Path2D cannot be read back nor sent to a worker. This one remembers how it
// was made, so that the painter (painter.js) can make it again on its side.
// It has to be in place before the first tile path is traced (boot.js).
const CODES = ['moveTo', 'lineTo', 'closePath', 'rect', 'arc', 'arcTo', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'roundRect'];
const Plain = globalThis.Path2D;
class LoggedPath extends Plain {
  constructor(from) {
    super(from);
    // [code, how many numbers, numbers…]; text and other paths as they are.
    this.log = from instanceof LoggedPath ? [...from.log] : from === undefined ? [] : [-1, 1, from]
  }
  addPath(path, by) {
    super.addPath(path, by);
    if (by || !path.log) this.log = null; else this.log?.push(...path.log)
  }
}
CODES.forEach((name, code) => {
  const own = Plain.prototype[name];
  if (own) LoggedPath.prototype[name] = function (...a) {
    own.apply(this, a);
    if (!this.log) return;
    if (a.some(v => typeof v === 'object')) { this.log = null; return }
    this.log.push(code, a.length);
    for (const v of a) this.log.push(v)
  }
});
globalThis.Path2D = LoggedPath;
export { CODES };
