"use client";

import { useCallback, useEffect, useId, useRef } from "react";

export function usePopover(align: "start" | "center" | "end" = "end") {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const position = useCallback(() => {
    const button = trigger.current;
    const popover = content.current;
    if (!button || !popover?.matches(":popover-open")) return;
    const bounds = button.getBoundingClientRect();
    popover.style.setProperty("--anchor-width", `${bounds.width}px`);
    const below = window.innerHeight - bounds.bottom - 20;
    const above = bounds.top - 20;
    const opensBelow = below >= 240 || below >= above;
    popover.style.maxHeight = `${Math.max(0, opensBelow ? below : above)}px`;
    const left =
      align === "start"
        ? bounds.left
        : align === "center"
          ? bounds.left + bounds.width / 2 - popover.offsetWidth / 2
          : bounds.right - popover.offsetWidth;
    popover.style.left = `${Math.max(12, Math.min(left, window.innerWidth - popover.offsetWidth - 12))}px`;
    popover.style.top = `${Math.max(12, opensBelow ? bounds.bottom + 8 : bounds.top - popover.offsetHeight - 8)}px`;
  }, [align]);
  useEffect(() => {
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    const observer = new ResizeObserver(position);
    if (content.current) observer.observe(content.current);
    if (trigger.current) observer.observe(trigger.current);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      observer.disconnect();
    };
  }, [position]);
  return { id, trigger, content, position };
}
