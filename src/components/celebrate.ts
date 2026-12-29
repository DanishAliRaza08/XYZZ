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

/**
 * "Drop into the bag": a copy of the product photo flies in an arc into the header's bag icon, which then bounces
 * and sends up a little confetti. Falls back to plain confetti when there's no bag icon on screen.
 */
export function flyToBag(source: Element | null) {
  const bag = document.querySelector("[data-bag-target]");
  if (!source || !bag || reducedMotion()) return confettiFromElement(source);
  const from = source.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  const img = source instanceof HTMLImageElement ? source : source.querySelector("img");
  const ghost = document.createElement("div");
  ghost.className = "fly-ghost";
  ghost.setAttribute("aria-hidden", "true");
  const size = Math.min(from.width, from.height, 260);
  Object.assign(ghost.style, { left: `${from.left + from.width / 2 - size / 2}px`, top: `${from.top + from.height / 2 - size / 2}px`, width: `${size}px`, height: `${size}px` });
  if (img?.currentSrc || img?.src) ghost.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = 28 / size;
  const anim = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 140}px) scale(${(1 + end) / 2}) rotate(-12deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(8deg)`, opacity: 0.6 },
    ],
    { duration: 850, easing: "cubic-bezier(.45,.05,.4,1)" },
  );
  anim.onfinish = () => {
    ghost.remove();
    bag.classList.remove("bag-bump");
    void (bag as HTMLElement).offsetWidth; // restart the bounce
    bag.classList.add("bag-bump");
    confettiFrom(to.left + to.width / 2, to.top + to.height / 2, 26);
  };
}
