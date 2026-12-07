import { z } from "zod";
import {
  allBooks,
  editionBooks,
  isTranslation,
  type Translation,
} from "./model";

const key = "scholion.workspace.v1";
const schema = z.object({
  pane: z.enum(["books", "search"]).nullable(),
  search: z
    .object({
      query: z.string().max(200),
      translation: z.custom<Translation>(
        (value) => typeof value === "string" && isTranslation(value),
      ),
      scope: z
        .string()
        .refine(
          (value) =>
            ["all", "OT", "NT", "DC"].includes(value) ||
            allBooks.some((book) => String(book.order) === value),
        ),
      offset: z.number().int().min(0).max(100000),
    })
    .refine(
      (search) =>
        search.scope === "all" ||
        editionBooks(search.translation).some(
          (book) =>
            book.testament === search.scope ||
            String(book.order) === search.scope,
        ),
    ),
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
