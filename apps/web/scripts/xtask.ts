import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const localCargo = join(homedir(), ".cargo/bin/cargo");
const result = spawnSync(
  existsSync(localCargo) ? localCargo : "cargo",
  ["xtask", ...process.argv.slice(2)],
  {
    cwd: fileURLToPath(new URL("../../../", import.meta.url)),
    stdio: "inherit",
  },
);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
