import { describe, expect, it } from "vitest";
import { somar, somarInput } from "../../src/core/tools/somar.ts";

describe("tool somar", () => {
  it("soma dois números", () => {
    expect(somar({ a: 2, b: 3 })).toStrictEqual({ resultado: 5 });
  });

  it("rejeita input que não é número", () => {
    expect(somarInput.safeParse({ a: "2", b: 3 }).success).toBe(false);
  });
});
