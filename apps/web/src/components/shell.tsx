"use client";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import {
  Search,
  BookOpen,
  CalendarDays,
  Compass,
  Bookmark,
  Sun,
  Languages,
  Settings,
  X,
} from "lucide-react";
import { Onboarding } from "./onboarding";
import { Appearance } from "./appearance";
const navigation = [
  { href: "/", label: "Open a chapter", icon: BookOpen },
  { href: "/search", label: "Search", icon: Search },
  { href: "/bible", label: "Books & translations", icon: BookOpen },
  { href: "/plans", label: "Reading plans", icon: CalendarDays },
  { href: "/library", label: "Your library", icon: Bookmark },
  { href: "/today", label: "Today’s verse & fact", icon: Sun },
  { href: "/strongs", label: "Greek & Hebrew", icon: Languages },
  { href: "/explore", label: "Maps & art", icon: Compass },
  { href: "/settings", label: "Offline & settings", icon: Settings },
];
export function Header() {
  const path = usePathname(),
    sidebar = useRef<HTMLDialogElement>(null);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-toolbar-start">
          <button
            className="toolbar-brand"
            aria-label="Open Scholion sidebar"
            title="Open sidebar"
            onClick={() => sidebar.current?.showModal()}
          >
            <span className="toolbar-brand-art" aria-hidden="true" />
          </button>
        </div>
        <span className="toolbar-section-title">
          {(
            {
              bible: "Bible",
              search: "Search",
              plans: "Reading plans",
              library: "Library",
              today: "Today",
              strongs: "Lexicon",
              explore: "Explore",
              settings: "Settings",
              about: "About",
              credits: "Sources",
              "brand-review": "Identity",
            } as Record<string, string>
          )[path.split("/")[1]] ?? ""}
        </span>
        <div className="header-actions">
          <Appearance />
          <a
            href="/search"
            className="icon-button"
            aria-label="Search the Bible"
            title="Search"
          >
            <Search size={20} />
          </a>
        </div>
      </header>
      <dialog
        ref={sidebar}
        className="app-sidebar"
        aria-labelledby="sidebar-title"
      >
        <div className="sidebar-heading">
          <a href="/" id="sidebar-title" aria-label="Scholion Bible home">
            <span className="sidebar-brand-art" aria-hidden="true" />
          </a>
          <button
            className="icon-button"
            aria-label="Close sidebar"
            onClick={() => sidebar.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Main">
          {navigation.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Onboarding onOpen={() => sidebar.current?.close()} />
          <div>
            <a href="/about">About Scholion</a>
            <a href="/credits">Sources & credits</a>
          </div>
          <p>
            A closer reading.
            <br />
            Free forever.
          </p>
        </div>
      </dialog>
      <Onboarding autoStart showTrigger={false} />
    </>
  );
}
export function Footer() {
  return (
    <footer className="app-footer">
      <p>
        <a href="/about#the-name">Scholion</a> means a short explanatory note
        beside a text. A little help for a closer reading.
      </p>
      <div className="footer-links">
        <a href="/credits">Sources</a>
        <a href="https://safehold.app/">Safehold</a>
        <a href="https://ministryway.com/">Ministry Way</a>
      </div>
    </footer>
  );
}
