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

/**
 * "Drop into the bag": a shopping bag pops up, the product photo jumps into it, the bag gives a little bounce and
 * then flies up into the header's bag icon (which bounces, with a little confetti). Resolves when it's finished,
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
  const left = window.innerWidth / 2 - bagW / 2;
  const top = Math.min(window.innerHeight - bagH - 24, window.innerHeight * 0.58);

  const bag = document.createElement("div");
  bag.className = "drop-bag";
  bag.setAttribute("aria-hidden", "true");
  Object.assign(bag.style, { left: `${left}px`, top: `${top}px`, width: `${bagW}px`, height: `${bagH}px` });
  bag.innerHTML = `<div class="drop-bag-back">${BAG_SVG("back")}</div><div class="drop-bag-item"></div><div class="drop-bag-front">${BAG_SVG("front")}</div>`;
  const item = bag.querySelector<HTMLElement>(".drop-bag-item")!;
  const size = Math.min(from.width, from.height, 240);
  // The photo starts exactly where it is on the page (coordinates inside the bag box).
  Object.assign(item.style, { width: `${size}px`, height: `${size}px`, left: `${from.left + from.width / 2 - size / 2 - left}px`, top: `${from.top + from.height / 2 - size / 2 - top}px` });
  if (img?.currentSrc || img?.src) item.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  document.body.appendChild(bag);

  try {
    // 1. The bag pops up.
    await bag.animate([{ transform: "translateY(40px) scale(0.4)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.3,1.5,.5,1)" }).finished;
    // 2. The photo jumps in an arc and drops into the bag's opening.
    const dx = bagW / 2 - (from.left + from.width / 2 - left);
    const dy = bagH * 0.42 - (from.top + from.height / 2 - top);
    const end = (bagW * 0.62) / size;
    await item.animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)" },
        { transform: `translate(${dx * 0.5}px, ${Math.min(dy * 0.5, 0) - 150}px) scale(${(1 + end) / 2}) rotate(-10deg)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(4deg)` },
      ],
      { duration: 620, easing: "cubic-bezier(.45,.05,.4,1)", fill: "forwards" },
    ).finished;
    item.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${end})` }, { transform: `translate(${dx}px, ${dy + bagH * 0.35}px) scale(${end * 0.9})` }], { duration: 180, fill: "forwards", easing: "ease-in" });
    // 3. A little squash as it lands.
    await bag.animate([{ transform: "none" }, { transform: "scale(1.08, 0.9)" }, { transform: "scale(0.96, 1.05)" }, { transform: "none" }], { duration: 300, easing: "ease-out" }).finished;
    // 4. The bag flies up into the bag icon.
    const to = target.getBoundingClientRect();
    const tx = to.left + to.width / 2 - (left + bagW / 2);
    const ty = to.top + to.height / 2 - (top + bagH / 2);
    await bag.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${tx * 0.35}px, ${ty * 0.55}px) scale(0.6) rotate(-6deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px, ${ty}px) scale(${24 / bagW}) rotate(0deg)`, opacity: 0.4 },
      ],
      { duration: 620, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" },
    ).finished;
    target.classList.remove("bag-bump");
    void (target as HTMLElement).offsetWidth; // restart the bounce
    target.classList.add("bag-bump");
    confettiFrom(to.left + to.width / 2, to.top + to.height / 2, 26);
  } finally {
    bag.remove();
  }
}
