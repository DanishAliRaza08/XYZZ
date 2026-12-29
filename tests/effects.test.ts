// Admin → Site settings → Effects & animations: saved switches over the defaults.
import { describe, expect, it } from "vitest";
import { DEFAULT_EFFECTS, EFFECTS, resolveEffects } from "@/lib/effects";

describe("resolveEffects", () => {
  it("starts with every effect on, and keeps what was switched off", () => {
    expect(Object.values(DEFAULT_EFFECTS).every(Boolean)).toBe(true);
    expect(resolveEffects(undefined)).toEqual(DEFAULT_EFFECTS);
    const r = resolveEffects({ rail: false, particleText: false, bogus: false, flashlight: "no" });
    expect(r.rail).toBe(false);
    expect(r.particleText).toBe(false);
    expect(r.flashlight).toBe(true); // not a true/false value: default
    expect(Object.keys(r)).toEqual(EFFECTS.map((e) => e.key));
  });
});
