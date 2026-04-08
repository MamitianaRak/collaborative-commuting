import { describe, expect, it } from "vitest";
import { calculateTotalPrice, formatPrice } from "./formatters";

describe("formatters utils", () => {
  it("formats price with euro symbol and two decimals", () => {
    expect(formatPrice(15)).toBe("15.00€");
  });

  it("calculates total price from unit price and seats", () => {
    expect(calculateTotalPrice(12, 3)).toBe(36);
  });
});
