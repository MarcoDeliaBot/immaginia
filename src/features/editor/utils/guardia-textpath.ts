// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA DEL TEXT-PATH (feedback utente del 10/8: «this.path.toObject is
// not a function» su /editor, [RECUPERO ERRORE APP]).
//
// IL MECCANISMO, misurato su fabric 5.3 (`dist/fabric.js:27411`, Text#toObject):
//   if (obj.path) { obj.path = this.path.toObject(); }
// Un Testo con una proprietà `path` verità ma non-fabric (un oggetto qualunque
// arrivato da un JSON importato o incollato) fa esplodere OGNI serializzazione:
// ogni salvataggio lancia l'errore e il progetto resta prigioniero nel editor
// (il report del 10/8 è esattamente questo).
//
// NOI NON SUPPORTIAMO textPath: una `path` su un Testo non è mai una nostra
// funzionalità, è sempre un corpo estraneo. La guardia la scarta al momento
// della serializzazione invece di rompere il salvataggio. Il modulo è PURO e
// va importato dalla radice dell'editor come serialization-keys.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

const haToObject = (p: unknown): boolean =>
  !!p && typeof (p as { toObject?: unknown }).toObject === "function";

type TextConPath = {
  path?: unknown;
  toObject: ((props?: string[]) => unknown) & { __guardiaPath?: boolean };
};

const prototipo = fabric.Text?.prototype as unknown as TextConPath | undefined;
if (prototipo && typeof prototipo.toObject === "function" && !prototipo.toObject.__guardiaPath) {
  const toObjectOriginale = prototipo.toObject;
  const conGuardia = function (this: TextConPath, props?: string[]) {
    if (this.path && !haToObject(this.path)) delete this.path;
    return toObjectOriginale.call(this, props);
  } as TextConPath["toObject"] & { __guardiaPath: true };
  conGuardia.__guardiaPath = true;
  prototipo.toObject = conGuardia;
}
