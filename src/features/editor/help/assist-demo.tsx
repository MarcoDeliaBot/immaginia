"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Demo animate dell'assistente "come funziona": micro-animazioni in CSS/SVG (le
// nostre "GIF", ma vettoriali, nitide e senza file). Una scena per argomento.
// Tutte le keyframes stanno in un unico <style> con prefisso imgd- (nessuna
// collisione). Puramente decorative → aria-hidden.
// ─────────────────────────────────────────────────────────────────────────────

import { DemoScene } from "./assist-content";

const CSS = `
@keyframes imgd-caret { 0%,49%{opacity:1} 50%,100%{opacity:0} }
@keyframes imgd-pop { 0%{transform:scale(0);opacity:0} 60%{transform:scale(1.12)} 100%{transform:scale(1);opacity:1} }
@keyframes imgd-pulse { 0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(124,58,237,.5)} 50%{transform:scale(.92);box-shadow:0 0 0 10px rgba(124,58,237,0)} }
@keyframes imgd-color { 0%{background:#7C3AED} 25%{background:#EF4444} 50%{background:#2BC48A} 75%{background:#FFB13D} 100%{background:#7C3AED} }
@keyframes imgd-drop { 0%{transform:translateY(-34px);opacity:0} 60%{opacity:1} 100%{transform:translateY(0);opacity:1} }
@keyframes imgd-twinkle { 0%,100%{opacity:.2;transform:scale(.7)} 50%{opacity:1;transform:scale(1.1)} }
@keyframes imgd-fadeeach { 0%,26%{opacity:1} 33%,100%{opacity:0} }
@keyframes imgd-fly { 0%{transform:translateX(0) scale(1);opacity:1} 70%{opacity:1} 100%{transform:translateX(120px) scale(.3);opacity:0} }
@keyframes imgd-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(5px)} }
@keyframes imgd-press { 0%,100%{transform:translateY(0);box-shadow:0 3px 0 #c4b5fd} 50%{transform:translateY(3px);box-shadow:0 0 0 #c4b5fd} }
@keyframes imgd-rise { 0%{transform:translateY(0);z-index:1} 50%{transform:translateY(-14px);z-index:3} 100%{transform:translateY(0);z-index:3} }
@keyframes imgd-grow { 0%,100%{transform:scale(1);border-color:#e2e8f0} 50%{transform:scale(1.08);border-color:#7C3AED} }
.imgd-stage{position:relative;height:132px;border-radius:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#faf5ff,#eef2ff)}
`;

const chip = "rounded-md bg-white shadow-sm border flex items-center justify-center";

export const AssistDemo = ({ scene }: { scene: DemoScene }) => {
  return (
    <div className="imgd-stage" aria-hidden data-testid="assist-demo" data-scene={scene}>
      <style>{CSS}</style>
      {scene === "text" && (
        <div className="flex items-center gap-1">
          <span className="text-[40px] font-bold text-slate-800" style={{ animation: "imgd-pop .8s ease" }}>
            Aa
          </span>
          <span className="w-[3px] h-9 bg-primary" style={{ animation: "imgd-caret 1s steps(1) infinite" }} />
        </div>
      )}

      {scene === "shapes" && (
        <div className="flex items-center gap-3">
          {["#7C3AED", "#2BC48A", "#FFB13D"].map((c, i) => (
            <span
              key={i}
              className={i === 1 ? "rounded-full" : i === 2 ? "" : "rounded-md"}
              style={{
                width: 40, height: 40, background: c,
                clipPath: i === 2 ? "polygon(50% 0,100% 100%,0 100%)" : undefined,
                animation: `imgd-pop .6s ease ${i * 0.25}s both`,
              }}
            />
          ))}
        </div>
      )}

      {scene === "color" && (
        <span className="rounded-xl shadow-sm" style={{ width: 66, height: 66, animation: "imgd-color 3s linear infinite" }} />
      )}

      {scene === "upload" && (
        <div className="w-[90px] h-[72px] rounded-lg border-2 border-dashed border-primary/40 flex items-center justify-center">
          <div
            className="w-[64px] h-[48px] rounded-md"
            style={{ background: "linear-gradient(135deg,#a78bfa,#f0abfc)", animation: "imgd-drop 1.6s ease infinite" }}
          />
        </div>
      )}

      {scene === "sparkle" && (
        <div className="relative">
          <div className="w-[92px] h-[70px] rounded-md" style={{ background: "linear-gradient(135deg,#34d399,#22d3ee)" }} />
          {[[-6, -6], [88, 4], [40, 62]].map(([x, y], i) => (
            <span key={i} className="absolute text-marchio-testo text-lg" style={{ left: x, top: y, animation: `imgd-twinkle 1.3s ease ${i * 0.3}s infinite` }}>
              ✦
            </span>
          ))}
        </div>
      )}

      {scene === "font" && (
        <div className="relative h-12 w-24 flex items-center justify-center">
          {[
            ["Playfair Display", 0],
            ["Pacifico", 1],
            ["Bebas Neue", 2],
          ].map(([f, i]) => (
            <span
              key={f as string}
              className="absolute text-[38px] text-slate-800"
              style={{ fontFamily: f as string, animation: `imgd-fadeeach 3s ease ${(i as number) * 1}s infinite` }}
            >
              Aa
            </span>
          ))}
        </div>
      )}

      {scene === "layers" && (
        <div className="relative w-[90px] h-[64px]">
          {["#c4b5fd", "#93c5fd", "#6ee7b7"].map((c, i) => (
            <span
              key={i}
              className="absolute rounded-md border border-white shadow-sm"
              style={{ width: 56, height: 40, left: i * 12, top: i * 8, background: c, animation: i === 2 ? "imgd-rise 2.4s ease infinite" : undefined }}
            />
          ))}
        </div>
      )}

      {scene === "template" && (
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`${chip} w-9 h-9`}
              style={{ animation: i === 0 ? "imgd-grow 2s ease infinite" : undefined }}
            >
              <span className="w-4 h-4 rounded-sm bg-gradient-to-br from-violet-300 to-fuchsia-300" />
            </span>
          ))}
        </div>
      )}

      {scene === "download" && (
        <div className="flex flex-col items-center gap-2">
          <div className="w-[52px] h-[64px] rounded-md bg-white border shadow-sm flex items-end justify-center pb-1">
            <span className="text-marchio-testo text-xl" style={{ animation: "imgd-bob 1.2s ease infinite" }}>
              ↓
            </span>
          </div>
          <div className="w-[60px] h-1.5 rounded-full bg-primary/20 overflow-hidden">
            <div className="h-full bg-primary" style={{ width: "60%", animation: "imgd-bob 1.2s ease infinite" }} />
          </div>
        </div>
      )}

      {scene === "publish" && (
        <div className="relative w-[180px] h-[70px] flex items-center">
          <span
            className="absolute left-1 rounded-md shadow-sm"
            style={{ width: 44, height: 56, background: "linear-gradient(135deg,#a78bfa,#f0abfc)", animation: "imgd-fly 2.2s ease infinite" }}
          />
          <span className="absolute right-2 w-[52px] h-[52px] rounded-full border-2 border-primary/50 flex items-center justify-center text-marchio-testo text-2xl">
            🌐
          </span>
        </div>
      )}

      {scene === "keys" && (
        <div className="flex items-center gap-2">
          {["Ctrl", "Z"].map((k, i) => (
            <span
              key={k}
              className="px-2.5 py-1.5 rounded-md bg-white border text-[13px] font-semibold text-slate-700"
              style={{ animation: `imgd-press 1.1s ease ${i * 0.15}s infinite` }}
            >
              {k}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
