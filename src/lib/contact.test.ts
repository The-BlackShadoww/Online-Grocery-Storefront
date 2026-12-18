import { describe, expect, it } from "vitest";
import { isValidPhone, normalizePhone } from "./contact";

describe("phone numbers", () => {
  it("removes spaces, dashes and the +88 country code", () => {
    expect(normalizePhone("01712345678")).toBe("01712345678");
    expect(normalizePhone("01712-345678")).toBe("01712345678");
    expect(normalizePhone("+880 1712 345678")).toBe("01712345678");
    expect(normalizePhone("8801712345678")).toBe("01712345678");
  });

  it("accepts 01 and then 9 more digits, nothing else", () => {
    expect(isValidPhone("01712345678")).toBe(true);
    expect(isValidPhone("0171234567")).toBe(false); // one digit short
    expect(isValidPhone("017123456789")).toBe(false); // one digit too many
    expect(isValidPhone("02712345678")).toBe(false); // must start with 01
    expect(isValidPhone("0171234567a")).toBe(false);
  });
});
