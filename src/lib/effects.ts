// The shop's visual effects (Admin → Site settings → Effects & animations). Each can be switched off there;
// all of them calm down for visitors whose device asks for reduced motion. No server-only imports.

export const EFFECTS = [
  { key: "rail", label: "The Rail", help: "Homepage: products hang on a clothes rail that moves slowly along; pointing stops it, clicking a piece opens it." },
  { key: "flyToBag", label: "Drop into the bag", help: "When something is added to the bag, the product is wrapped in a polythene bag, jumps into a shopping bag, and the bag flies up to the bag icon." },
  { key: "liquidGlass", label: "Liquid glass", help: "Frosted-glass header and buttons over pictures." },
  { key: "sunsetScroll", label: "Sunset scroll", help: "The homepage banner turns from day to dusk as you scroll down." },
  { key: "inkReveal", label: "Ink reveal", help: "Pictures appear with spreading ink as they scroll into view." },
  { key: "pondRipple", label: "Pond ripple", help: "Collection and department pictures ripple like water when pointed at." },
  { key: "flashlight", label: "Flashlight (After dark)", help: "Homepage: a dark section where a spotlight follows the mouse or finger over a picture." },
  { key: "portalZoom", label: "Portal zoom", help: "Homepage: a picture window that grows to fill the screen as you scroll." },
  { key: "particleText", label: "Particle text", help: "Homepage: your shop name made of glittering particles that scatter away from the mouse." },
] as const;

export type EffectKey = (typeof EFFECTS)[number]["key"];
export type Effects = Record<EffectKey, boolean>;

export const DEFAULT_EFFECTS: Effects = Object.fromEntries(EFFECTS.map((e) => [e.key, true])) as Effects;

/** Saved switches over the defaults (an effect added later starts switched on). */
export function resolveEffects(saved: Partial<Record<string, unknown>> | null | undefined): Effects {
  const out = { ...DEFAULT_EFFECTS };
  for (const e of EFFECTS) if (typeof saved?.[e.key] === "boolean") out[e.key] = saved[e.key] as boolean;
  return out;
}
