import { afterEach, expect, it, vi } from "vitest";
import {
  readWorkspaceSession,
  writeWorkspaceSession,
} from "./workspace-session";

afterEach(() => vi.unstubAllGlobals());

it("restores search and filters after offline document navigation", () => {
  let value: string | null = null;
  vi.stubGlobal("sessionStorage", {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  });
  expect(readWorkspaceSession()).toBeNull();
  const session = {
    pane: "search" as const,
    search: {
      query: "lemma:λόγος",
      translation: "web" as const,
      scope: "NT",
      offset: 40,
    },
  };
  writeWorkspaceSession(session);
  expect(readWorkspaceSession()).toEqual(session);
});

it.each([
  "broken JSON",
  JSON.stringify({ pane: "study", search: {} }),
  JSON.stringify({
    pane: "search",
    search: {
      query: "x".repeat(201),
      translation: "bsb",
      scope: "all",
      offset: 0,
    },
  }),
  JSON.stringify({
    pane: "search",
    search: { query: "light", translation: "bsb", scope: "67", offset: 0 },
  }),
  JSON.stringify({
    pane: "search",
    search: { query: "light", translation: "bsb", scope: "all", offset: -1 },
  }),
])("ignores an invalid stored workspace: %s", (value) => {
  vi.stubGlobal("sessionStorage", { getItem: () => value });
  expect(readWorkspaceSession()).toBeNull();
});

it("continues reading when session storage is unavailable", () => {
  vi.stubGlobal("sessionStorage", {
    getItem: () => {
      throw new Error("Storage blocked");
    },
    setItem: () => {
      throw new Error("Storage blocked");
    },
  });
  expect(readWorkspaceSession()).toBeNull();
  expect(() =>
    writeWorkspaceSession({
      pane: null,
      search: { query: "", translation: "bsb", scope: "all", offset: 0 },
    }),
  ).not.toThrow();
});
