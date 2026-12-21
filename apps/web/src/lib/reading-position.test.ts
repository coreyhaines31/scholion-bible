import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  dismissPosition,
  parsePosition,
  positionKey,
  readPosition,
  writePosition,
} from "./reading-position";

beforeAll(() => {
  vi.stubGlobal("window", new EventTarget());
});
function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}
const at = new Date("2026-12-21T10:00:00.000Z");

describe("reading position", () => {
  it("saves and restores a validated position", () => {
    const store = memory();
    writePosition(
      { book: "john", chapter: 3, anchor: "16", translation: "bsb" },
      store,
      at,
    );
    expect(readPosition(store)).toEqual({
      book: "john",
      chapter: 3,
      anchor: "16",
      translation: "bsb",
      at: at.toISOString(),
    });
  });

  it("rejects tampered, unknown or out-of-range values", () => {
    const valid = {
      book: "john",
      chapter: 3,
      translation: "kjv",
      at: at.toISOString(),
    };
    expect(parsePosition(JSON.stringify(valid))).not.toBeNull();
    for (const invalid of [
      { ...valid, chapter: 22 },
      { ...valid, book: "hezekiah" },
      { ...valid, translation: "niv" },
      { ...valid, anchor: "<b>" },
      { ...valid, at: "yesterday" },
      { ...valid, extra: true },
    ])
      expect(parsePosition(JSON.stringify(invalid))).toBeNull();
    expect(parsePosition("{not json")).toBeNull();
    expect(parsePosition(null)).toBeNull();
  });

  it("hides a dismissed position until the reader moves on", () => {
    const store = memory(),
      john = { book: "john", chapter: 3, translation: "bsb" as const };
    writePosition(john, store, at);
    dismissPosition(store);
    expect(readPosition(store)?.dismissed).toBe(true);
    writePosition({ ...john, chapter: 4 }, store, at);
    expect(readPosition(store)?.dismissed).toBeUndefined();
    expect(readPosition(store)?.chapter).toBe(4);
  });

  it("does nothing when storage is blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(readPosition(blocked)).toBeNull();
    expect(() =>
      writePosition(
        { book: "john", chapter: 1, translation: "bsb" },
        blocked,
        at,
      ),
    ).not.toThrow();
    expect(() => dismissPosition(blocked)).not.toThrow();
    expect(positionKey).toBe("scholion.position.v1");
  });
});
