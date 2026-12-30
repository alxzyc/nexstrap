import { describe, expect, it } from "vitest";
import {
  enable,
  extreme,
  level,
  minGrass,
  maxGrass,
  texture,
  msaa,
  edit,
  validate,
  presets,
  imported,
  diff,
} from "./model";
describe("profiles", () => {
  it("round trips every preset", () => {
    for (const p of presets)
      expect(imported(JSON.stringify(p), true)).toEqual(p);
  });
  it.each([
    "null",
    "false",
    "42",
    "[]",
    "{",
    '{"__proto__":1}',
    '{"DFIntTaskSchedulerTargetFps":999}',
    '{"FIntDebugForceMSAASamples":"2"}',
    '{"DFFlagTextureQualityOverrideEnabled":true}',
  ])("rejects %s", (raw) => expect(() => imported(raw, false)).toThrow());
  it("requires a known schema", () =>
    expect(() =>
      imported('{"name":"N","flags":{},"uri":"bad"}', true),
    ).toThrow());
  it("links texture settings and preserves MSAA", () => {
    const next = edit({ [msaa]: 4 }, texture, "0");
    expect(validate(next)).toEqual({ [msaa]: 4, [enable]: true, [texture]: 0 });
    const prev = edit(next, enable, "");
    expect(diff(prev, next)).toEqual([enable, texture]);
    expect(prev).toEqual({ [msaa]: 4 });
  });
});
it("keeps the Extreme settings bounded and pairs terrain distances", () => {
  const f = validate(extreme.flags);
  expect(Object.keys(f)).toHaveLength(6);
  expect(validate(edit(f, maxGrass, ""))[minGrass]).toBeUndefined();
  expect(() => validate({ [maxGrass]: 0 })).toThrow();
  expect(() => validate({ ...f, [level]: -1 })).toThrow();
  expect(() => validate({ ...f, DFIntTaskSchedulerTargetFps: 999 })).toThrow();
});
