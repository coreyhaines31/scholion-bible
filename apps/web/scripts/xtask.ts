import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cargoBin = join(
  process.env.CARGO_HOME || join(homedir(), ".cargo"),
  "bin",
);
const localCargo = join(cargoBin, "cargo");
const result = spawnSync(
  existsSync(localCargo) ? localCargo : "cargo",
  ["xtask", ...process.argv.slice(2)],
  {
    cwd: fileURLToPath(new URL("../../../", import.meta.url)),
    stdio: "inherit",
    env: {
      ...process.env,
      PATH: [cargoBin, process.env.PATH].filter(Boolean).join(delimiter),
    },
  },
);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
