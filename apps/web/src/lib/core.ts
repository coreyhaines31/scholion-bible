type CoreModule = {
  default: (options: { module_or_path: string }) => Promise<unknown>;
  pack_version: () => number;
  parse_reference: (input: string) => string;
  plan_days: (input: string) => string;
  plan_share: (input: string) => string;
  plan_import: (input: string) => string;
  plan_catch_up: (input: string, completed: string, today: string) => string;
  SearchEngine: new (corpus: string) => {
    search: (query: string, options: string) => string;
    free: () => void;
  };
};

let pending: Promise<CoreModule | null> | undefined;

export function getCore(): Promise<CoreModule | null> {
  pending ??= (async () => {
    if (typeof WebAssembly === "undefined") return null;
    try {
      const url = "/wasm/bible_wasm.js";
      const core = (await import(/* webpackIgnore: true */ url)) as CoreModule;
      await core.default({ module_or_path: "/wasm/bible_wasm_bg.wasm" });
      if (core.pack_version() !== 1)
        throw new Error("Unsupported data version");
      return core;
    } catch (error) {
      if (process.env.NEXT_PUBLIC_REQUIRE_WASM === "1") throw error;
      return null;
    }
  })();
  return pending;
}
