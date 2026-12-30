import { describe, expect, it } from "vitest";

import { noteToFrequency } from "../src/ts/modules/musicTheory";

describe("open string note frequencies", () => {
  it("tunes concert A4 to 440 Hz", () => {
    expect(noteToFrequency("A", 4)).toBe(440);
  });

  it("places the standard tuning open strings at their known pitches", () => {
    expect(noteToFrequency("E", 2)).toBeCloseTo(82.41, 2);
    expect(noteToFrequency("A", 2)).toBeCloseTo(110, 2);
    expect(noteToFrequency("D", 3)).toBeCloseTo(146.83, 2);
    expect(noteToFrequency("G", 3)).toBeCloseTo(196, 2);
    expect(noteToFrequency("B", 3)).toBeCloseTo(246.94, 2);
    expect(noteToFrequency("E", 4)).toBeCloseTo(329.63, 2);
  });

  it("doubles the frequency an octave higher", () => {
    expect(noteToFrequency("E", 3)).toBeCloseTo(noteToFrequency("E", 2) * 2, 5);
  });

  it("places middle C at its known pitch", () => {
    expect(noteToFrequency("C", 4)).toBeCloseTo(261.63, 2);
  });
});
