import { expect, test } from "bun:test";
import { isCookieHeader } from "./cookie";

test("accepts a normal Cookie request header", () => {
  expect(isCookieHeader("a=1; b=two=2; _utoken=abc")).toBe(true);
  expect(isCookieHeader("a=1; b=2;")).toBe(true);
});

test("rejects empty, control characters and malformed pairs", () => {
  expect(isCookieHeader("")).toBe(false);
  expect(isCookieHeader("a=1\r\nInjected: x")).toBe(false);
  expect(isCookieHeader("not-a-pair")).toBe(false);
  expect(isCookieHeader(`${"a".repeat(20_000)}=1`)).toBe(false);
});
