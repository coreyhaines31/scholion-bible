"use client";

import {
  createContext,
  useContext,
  type Dispatch,
  type SetStateAction,
  type MouseEvent,
} from "react";
import type { Translation } from "@/lib/model";
import { writeWorkspaceSession } from "@/lib/workspace-session";

export type WorkspacePassage = {
  book: string;
  chapter: number;
  translation: Translation;
};
export type WorkspacePane = "books" | "search" | "study" | null;
export type WorkspaceSearch = {
  query: string;
  translation: Translation;
  scope: string;
  offset: number;
};
export const WorkspaceContext = createContext<{
  pane: WorkspacePane;
  setPane: Dispatch<SetStateAction<WorkspacePane>>;
  passage: WorkspacePassage | null;
  setPassage: Dispatch<SetStateAction<WorkspacePassage | null>>;
  search: WorkspaceSearch;
  setSearch: Dispatch<SetStateAction<WorkspaceSearch>>;
  startTour: () => void;
} | null>(null);

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Reader tools require the app workspace.");
  return workspace;
}

export function useMobileNavigation() {
  const { setPane, search } = useWorkspace();
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !window.matchMedia("(max-width: 760px)").matches
    )
      return;
    setPane(null);
    writeWorkspaceSession({ pane: null, search });
  };
}
