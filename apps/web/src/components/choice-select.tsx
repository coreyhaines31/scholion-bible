"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { usePopover } from "./use-popover";

type Choice = { value: string; label: string; description?: string };

export function ChoiceSelect({
  label,
  value,
  options,
  onValueChange,
  className = "",
}: {
  label: string;
  value: string;
  options: readonly Choice[];
  onValueChange: (value: string) => void;
  className?: string;
}) {
  const { id, trigger, content, position } = usePopover("start");
  const [open, setOpen] = useState(false);
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selected);
  const typed = useRef({ text: "", time: 0 });

  useEffect(() => {
    if (open)
      document
        .getElementById(`${id}-${active}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, id, open]);

  function choose(index: number) {
    content.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
    if (options[index] && options[index].value !== value)
      onValueChange(options[index].value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Tab") {
      content.current?.hidePopover();
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
      }
      content.current?.hidePopover();
      return;
    }
    if (
      ["Enter", " ", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
    ) {
      event.preventDefault();
      if (open && (event.key === "Enter" || event.key === " ")) {
        choose(active);
        return;
      }
      const start = open ? active : selected;
      setActive(
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : event.key === "ArrowDown"
              ? Math.min(options.length - 1, start + (open ? 1 : 0))
              : event.key === "ArrowUp"
                ? Math.max(0, start - (open ? 1 : 0))
                : start,
      );
      content.current?.showPopover();
    } else if (event.key.length === 1) {
      event.preventDefault();
      const now = Date.now();
      typed.current = {
        text:
          now - typed.current.time < 700
            ? typed.current.text + event.key
            : event.key,
        time: now,
      };
      const match = options.findIndex((option) =>
        option.label.toLowerCase().startsWith(typed.current.text.toLowerCase()),
      );
      if (match >= 0) {
        setActive(match);
        content.current?.showPopover();
      }
    }
  }

  return (
    <div className={`choice-select ${className}`}>
      <button
        ref={trigger}
        type="button"
        className="choice-trigger"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        aria-haspopup="listbox"
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        popoverTarget={id}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setActive(selected);
        }}
        onKeyDown={onKeyDown}
      >
        <span>{options[selected]?.label}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        ref={content}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={label}
        className="reader-popover choice-list"
        onToggle={(event) => {
          setOpen(event.newState === "open");
          position();
        }}
      >
        {options.map((option, index) => (
          <div
            id={`${id}-${index}`}
            key={option.value}
            role="option"
            aria-selected={option.value === value}
            data-active={active === index}
            className="choice-option"
            onMouseDown={(event) => event.preventDefault()}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(index)}
          >
            <span>
              {option.label}
              {option.description && <small>{option.description}</small>}
            </span>
            {option.value === value && <Check size={15} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </div>
  );
}
