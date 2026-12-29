// A short confetti / firework burst for happy moments (added to bag, order paid). Plain DOM, no library:
// the pieces are absolutely positioned spans animated by CSS (globals.css → .confetti-piece) and removed after.
// Does nothing for visitors who ask their device to reduce motion.

const COLOURS = ["#e63946", "#f4a261", "#ffd166", "#06d6a0", "#118ab2", "#9b5de5", "#ff70a6", "#c9a85b"];

function reducedMotion() {
  return typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function layer() {
  const el = document.createElement("div");
  el.className = "confetti-layer";
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
  return el;
}

/** Confetti shooting up from a point (e.g. the button that was pressed), then falling. */
export function confettiFrom(x: number, y: number, count = 70) {
  if (reducedMotion()) return;
  const el = layer();
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = `confetti-piece${i % 3 === 0 ? " round" : ""}`;
    const angle = (-90 + (Math.random() - 0.5) * 140) * (Math.PI / 180); // mostly upwards
    const dist = 120 + Math.random() * 260;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = COLOURS[i % COLOURS.length];
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    p.style.setProperty("--fall", `${180 + Math.random() * 220}px`);
    p.style.setProperty("--spin", `${(Math.random() - 0.5) * 1080}deg`);
    p.style.animationDelay = `${Math.random() * 80}ms`;
    p.style.animationDuration = `${1300 + Math.random() * 700}ms`;
    el.appendChild(p);
  }
}

/** Confetti from an element's centre. */
export function confettiFromElement(target: Element | null) {
  if (!target) return confettiFrom(window.innerWidth / 2, window.innerHeight / 2);
  const r = target.getBoundingClientRect();
  confettiFrom(r.left + r.width / 2, r.top + r.height / 2);
}

/** A few firework bursts across the top of the screen (thank-you page). */
export function fireworks(bursts = 4) {
  if (reducedMotion()) return;
  const el = layer();
  for (let b = 0; b < bursts; b++) {
    const cx = window.innerWidth * (0.15 + Math.random() * 0.7);
    const cy = window.innerHeight * (0.15 + Math.random() * 0.3);
    const colour = COLOURS[(b * 3) % COLOURS.length];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement("span");
      p.className = "firework-spark";
      const angle = (i / 28) * Math.PI * 2;
      const dist = 70 + Math.random() * 50;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = colour;
      p.style.boxShadow = `0 0 6px ${colour}`;
      p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      p.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      p.style.animationDelay = `${b * 350}ms`;
      el.appendChild(p);
    }
  }
  setTimeout(() => confettiFrom(window.innerWidth / 2, window.innerHeight * 0.35, 90), 200);
}

const BAG_SVG = (part: "back" | "front") =>
  part === "back"
    ? `<svg viewBox="0 0 160 190" aria-hidden="true"><path d="M46 52 C46 14 114 14 114 52" fill="none" stroke="#2a2522" stroke-width="5" stroke-linecap="round"/><path d="M14 50 H146 L140 64 H20 Z" fill="#d9d2c6"/></svg>`
    : `<svg viewBox="0 0 160 190" aria-hidden="true"><path d="M12 58 H148 L140 186 H20 Z" fill="#fbfaf7" stroke="#2a2522" stroke-width="2"/><path d="M12 58 H148 L146 70 H14 Z" fill="#ece6dc"/><text x="80" y="128" text-anchor="middle" font-family="Georgia, serif" font-size="15" letter-spacing="3" fill="#2a2522">FASHION</text><text x="80" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="15" letter-spacing="3" fill="#2a2522">ROCKSTAR</text></svg>`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * "Drop into the bag": the product photo is wrapped in a clear polythene bag (it slides down over the photo with a
 * plastic shine), a shopping bag pops up, the wrapped product jumps in an arc and drops inside, the bag settles and
 * then flies up into the header's bag icon (which bounces, with a little confetti). The bag's back, the product and
 * the bag's front are separate layers, so the product really goes in behind the front. Resolves when it's finished,
 * so the "Added to your bag" pop-up can follow. Reduced motion, or no bag icon on screen: just confetti.
 */
export async function dropIntoBag(source: Element | null): Promise<void> {
  const target = document.querySelector("[data-bag-target]");
  if (!source || !target || reducedMotion() || !("animate" in HTMLElement.prototype)) {
    confettiFromElement(source);
    return;
  }
  const from = source.getBoundingClientRect();
  const img = source instanceof HTMLImageElement ? source : source.querySelector("img");
  const bagW = Math.min(170, window.innerWidth * 0.36);
  const bagH = bagW * (190 / 160);
  const bagX = window.innerWidth / 2 - bagW / 2;
  const bagY = Math.min(window.innerHeight - bagH - 24, window.innerHeight * 0.58);
  const size = Math.min(from.width, from.height, 260);
  const itemX = from.left + from.width / 2 - size / 2;
  const itemY = from.top + from.height / 2 - size / 2;

  const stage = document.createElement("div");
  stage.className = "drop-stage";
  stage.setAttribute("aria-hidden", "true");
  const box = (cls: string, x: number, y: number, w: number, h: number, html = "") => {
    const el = document.createElement("div");
    el.className = cls;
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    el.innerHTML = html;
    stage.appendChild(el);
    return el;
  };
  const back = box("drop-bag", bagX, bagY, bagW, bagH, BAG_SVG("back"));
  const item = box("drop-item", itemX, itemY, size, size, `<div class="drop-photo"></div><div class="drop-poly"><span class="drop-seal"></span><span class="drop-shine"></span></div>`);
  const front = box("drop-bag", bagX, bagY, bagW, bagH, BAG_SVG("front"));
  // The bag stays hidden until its pop-up animation starts.
  back.style.opacity = front.style.opacity = "0";
  const photo = item.querySelector<HTMLElement>(".drop-photo")!;
  const poly = item.querySelector<HTMLElement>(".drop-poly")!;
  const shine = item.querySelector<HTMLElement>(".drop-shine")!;
  if (img?.currentSrc || img?.src) photo.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  document.body.appendChild(stage);
  const bag = (frames: Keyframe[], o: KeyframeAnimationOptions) => Promise.all([back, front].map((el) => el.animate(frames, { fill: "forwards", ...o }).finished));

  try {
    // 1. The photo lifts off the page and the polythene slides down over it; the shopping bag pops up meanwhile.
    const lift = item.animate([{ transform: "scale(1)" }, { transform: "scale(0.82)" }], { duration: 440, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished;
    const wrap = poly.animate([{ clipPath: "inset(0 0 100% 0 round 10px)", opacity: 0.4 }, { clipPath: "inset(0 0 0% 0 round 10px)", opacity: 1 }], { duration: 460, delay: 80, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished;
    await wait(160);
    const pop = bag([{ transform: "translateY(30px) scale(0.55)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 400, easing: "cubic-bezier(.3,1.35,.5,1)" });
    await Promise.all([lift, wrap]);
    // The wrapped product tightens a little as the polythene is sealed, and a shine runs across the plastic.
    photo.animate([{ transform: "none" }, { transform: "scale(0.94, 0.96)" }], { duration: 220, easing: "ease-out", fill: "forwards" });
    await shine.animate([{ transform: "translateX(-120%) skewX(-18deg)" }, { transform: "translateX(220%) skewX(-18deg)" }], { duration: 360, easing: "ease-in-out", fill: "forwards" }).finished;
    await pop;

    // 2. The wrapped product jumps in an arc over the bag's opening, then drops inside, behind the front.
    const scale = (bagW * 0.66) / size;
    const dx = bagX + bagW / 2 - (itemX + size / 2);
    const dy = bagY + bagH * 0.3 - (itemY + size / 2);
    const peak = Math.min(dy, 0) * 0.5 - 130;
    await item.animate(
      [
        { transform: "translate(0, 0) scale(0.82) rotate(0deg)" },
        { transform: `translate(${dx * 0.5}px, ${peak}px) scale(${(0.82 + scale) / 2}) rotate(-8deg)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(3deg)` },
      ],
      { duration: 660, easing: "cubic-bezier(.42,0,.38,1)", fill: "forwards" },
    ).finished;
    const sink = item.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(3deg)`, opacity: 1 }, { transform: `translate(${dx}px, ${dy + bagH * 0.42}px) scale(${scale * 0.92}) rotate(0deg)`, opacity: 1 }],
      { duration: 280, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" },
    ).finished;
    // 3. The bag gives as it catches it, and settles.
    await wait(170);
    await bag([{ transform: "none" }, { transform: "scaleX(1.06) scaleY(0.93)", offset: 0.35 }, { transform: "scaleX(0.98) scaleY(1.03)", offset: 0.7 }, { transform: "none" }], { duration: 360, easing: "ease-out" });
    await sink;
    item.style.visibility = "hidden";

    // 4. The bag lifts and flies up into the bag icon.
    const to = target.getBoundingClientRect();
    const tx = to.left + to.width / 2 - (bagX + bagW / 2);
    const ty = to.top + to.height / 2 - (bagY + bagH / 2);
    await bag(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: "translate(0, 10px) scale(1.03, 0.97) rotate(0deg)", opacity: 1, offset: 0.12 },
        { transform: `translate(${tx * 0.4}px, ${ty * 0.5}px) scale(0.62) rotate(-5deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px, ${ty}px) scale(${26 / bagW}) rotate(0deg)`, opacity: 0.3 },
      ],
      { duration: 700, easing: "cubic-bezier(.45,0,.25,1)" },
    );
    target.classList.remove("bag-bump");
    void (target as HTMLElement).offsetWidth; // restart the bounce
    target.classList.add("bag-bump");
    confettiFrom(to.left + to.width / 2, to.top + to.height / 2, 26);
  } finally {
    stage.remove();
  }
}
