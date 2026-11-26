import { describe, expect, it } from "vitest";
import { keypadLength } from "./keypad";

describe("keypadLength", () => {
  it("returns the length of an all-digit passcode of 4 to 8 digits", () => {
    expect(keypadLength("1234")).toBe(4);
    expect(keypadLength("123456")).toBe(6);
    expect(keypadLength("12345678")).toBe(8);
  });

  it("keeps leading zeros", () => {
    expect(keypadLength("001234")).toBe(6);
  });

  it("returns null when the passcode is not 4 to 8 digits", () => {
    expect(keypadLength(undefined)).toBeNull();
    expect(keypadLength("")).toBeNull();
    expect(keypadLength("123")).toBeNull();
    expect(keypadLength("123456789")).toBeNull();
    expect(keypadLength("abc123")).toBeNull();
    expect(keypadLength("1234 ")).toBeNull();
    expect(keypadLength("test-pass-1234")).toBeNull();
  });
});
