import { describe, expect, it } from "vitest";
import app from "../../src/index.ts";

describe("worker", () => {
  it("responde no /health", async () => {
    const response = await app.request("/health");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toStrictEqual({ status: "ok" });
  });
});
