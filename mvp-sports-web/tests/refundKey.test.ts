import { describe, it, expect } from "vitest";
import { refundIdempotencyKey } from "@/utils/refundKey";

describe("refundIdempotencyKey", () => {
  it("keeps the base key when there are no recorded failures", () => {
    expect(refundIdempotencyKey("refund-b1", 0)).toBe("refund-b1");
  });

  it("uses a new key after each recorded failure so a manual retry is not replayed", () => {
    expect(refundIdempotencyKey("refund-b1", 1)).toBe("refund-b1-r1");
    expect(refundIdempotencyKey("refund-b1", 2)).toBe("refund-b1-r2");
  });

  it("falls back to the base key for invalid counts", () => {
    expect(refundIdempotencyKey("refund-b1", Number.NaN)).toBe("refund-b1");
    expect(refundIdempotencyKey("refund-b1", -3)).toBe("refund-b1");
  });
});
