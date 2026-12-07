"use client";

import { useCallback, useEffect, useId, useRef } from "react";

export function usePopover(align: "center" | "end" = "end") {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const position = useCallback(() => {
    const button = trigger.current;
    const popover = content.current;
    if (!button || !popover?.matches(":popover-open")) return;
    const bounds = button.getBoundingClientRect();
    const left =
      align === "center"
        ? bounds.left + bounds.width / 2 - popover.offsetWidth / 2
        : bounds.right - popover.offsetWidth;
    popover.style.left = `${Math.max(12, Math.min(left, window.innerWidth - popover.offsetWidth - 12))}px`;
    popover.style.top = `${Math.max(8, Math.min(bounds.bottom + 8, window.innerHeight - popover.offsetHeight - 12))}px`;
  }, [align]);
  useEffect(() => {
    window.addEventListener("resize", position);
    return () => window.removeEventListener("resize", position);
  }, [position]);
  return { id, trigger, content, position };
}
