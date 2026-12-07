import { z } from "zod";

const key = "scholion.workspace.v1";
const schema = z.object({
  pane: z.enum(["books", "search"]).nullable(),
  search: z.object({
    query: z.string().max(200),
    translation: z.enum(["bsb", "web", "kjv"]),
    scope: z.string().regex(/^(?:all|OT|NT|[1-9]|[1-5]\d|6[0-6])$/),
    offset: z.number().int().min(0).max(31102),
  }),
});
export type WorkspaceSession = z.infer<typeof schema>;

export function readWorkspaceSession(): WorkspaceSession | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > 4096) return null;
    return schema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeWorkspaceSession(value: WorkspaceSession) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Reading remains available when tab storage is blocked. */
  }
}
