"use client";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AppLink as Link } from "./app-link";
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
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react";
import { Onboarding } from "./onboarding";
import { Appearance } from "./appearance";
import { DevelopmentLogo } from "./brand/development-logo";
import { BookNavigation } from "./book-navigation";
import {
  WorkspaceContext,
  useWorkspace,
  useMobileNavigation,
  type WorkspacePane,
  type WorkspacePassage,
  type WorkspaceSearch,
} from "./workspace-context";
import { Search as BibleSearch } from "./search";
import {
  readWorkspaceSession,
  writeWorkspaceSession,
} from "@/lib/workspace-session";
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
const subscribe = () => () => {};
export function AppShell({ children }: { children: ReactNode }) {
  const [pane, setPane] = useState<WorkspacePane>(null);
  const [passage, setPassage] = useState<WorkspacePassage | null>(null);
  const [tourRequest, setTourRequest] = useState(0);
  const [search, setSearch] = useState<WorkspaceSearch>({
    query: "",
    translation: "bsb",
    scope: "all",
    offset: 0,
  });
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = readWorkspaceSession();
      if (saved) {
        setSearch(saved.search);
        setPane((current) => current ?? saved.pane);
      }
      setSessionReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (sessionReady)
      writeWorkspaceSession({ pane: pane === "study" ? null : pane, search });
  }, [sessionReady, pane, search]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearch((current) =>
          current.query || !passage
            ? current
            : { ...current, translation: passage.translation },
        );
        setPane("search");
        document
          .querySelector<HTMLInputElement>(".pane-search input[type='search']")
          ?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [passage]);
  return (
    <WorkspaceContext
      value={{
        pane,
        setPane,
        passage,
        setPassage,
        search,
        setSearch,
        startTour: () => setTourRequest((value) => value + 1),
      }}
    >
      <div
        className="app-shell"
        data-navigation={pane === "books" || pane === "search"}
      >
        <Header />
        <Onboarding request={tourRequest} />
        <div className="app-workspace">
          <NavigationPane />
          <div className="app-content">
            {children}
            <Footer />
          </div>
        </div>
      </div>
    </WorkspaceContext>
  );
}
function Header() {
  const pathname = usePathname();
  // The offline shell hydrates under the requested chapter URL.
  const path = useSyncExternalStore(
    subscribe,
    () => pathname,
    () => "",
  );
  const { pane, setPane, passage, search, setSearch } = useWorkspace();
  const navigationOpen = pane === "books" || pane === "search";
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-toolbar-start">
          <button
            className="icon-button sidebar-toggle"
            aria-label="Books & search"
            aria-expanded={navigationOpen}
            aria-controls="navigation-pane"
            title={
              navigationOpen ? "Hide books & search" : "Show books & search"
            }
            onClick={() => setPane(navigationOpen ? null : "books")}
          >
            {navigationOpen ? (
              <PanelLeftClose size={20} />
            ) : (
              <PanelLeftOpen size={20} />
            )}
          </button>
          {/* The logo still toggles for pointer users; the button above is the labelled control. */}
          <button
            className="toolbar-brand"
            tabIndex={-1}
            aria-hidden="true"
            title={
              navigationOpen ? "Hide books & search" : "Show books & search"
            }
            onClick={() => setPane(navigationOpen ? null : "books")}
          >
            <DevelopmentLogo />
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
          <button
            className="icon-button"
            aria-label="Search the Bible"
            title="Search (⌘K)"
            aria-expanded={pane === "search"}
            onClick={() => {
              if (!search.query && passage)
                setSearch({ ...search, translation: passage.translation });
              setPane(pane === "search" ? null : "search");
            }}
          >
            <Search size={20} />
          </button>
        </div>
      </header>
    </>
  );
}
function NavigationPane() {
  const path = usePathname();
  const { pane, setPane, search, startTour } = useWorkspace();
  const navigationOpen = pane === "books" || pane === "search";
  const dismissNavigation = useMobileNavigation();
  const [view, setView] = useState<"books" | "search">("books");
  if (navigationOpen && pane !== view) setView(pane);
  function closeNavigation() {
    setPane(null);
    document
      .querySelector<HTMLButtonElement>(".sidebar-toggle")
      ?.focus({ preventScroll: true });
  }
  return (
    <aside
      id="navigation-pane"
      className="navigation-pane"
      aria-label="Bible navigation"
      data-open={navigationOpen}
      inert={!navigationOpen}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !document.querySelector(":popover-open")
        ) {
          closeNavigation();
        }
      }}
    >
      <div className="navigation-pane-inner">
        <div className="sidebar-heading">
          <div className="navigation-views" aria-label="Navigation view">
            <button
              aria-pressed={view === "books"}
              onClick={() => setPane("books")}
            >
              Books
            </button>
            <button
              aria-pressed={view === "search"}
              onClick={() => setPane("search")}
            >
              Search
            </button>
          </div>
          <button
            className="icon-button"
            aria-label="Close sidebar"
            onClick={closeNavigation}
          >
            <X size={20} />
          </button>
        </div>
        <div className="navigation-body" hidden={view !== "books"}>
          <BookNavigation />
          <nav aria-label="Main">
            {navigation
              .filter(
                ({ href }) =>
                  href !== "/bible" &&
                  href !== "/strongs" &&
                  href !== "/search",
              )
              .map(({ href, label, icon: Icon }) => (
                <Link
                  prefetch={false}
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  onClick={dismissNavigation}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
          </nav>
          <div className="sidebar-bottom">
            <button
              className="text-link"
              onClick={() => {
                setPane(null);
                startTour();
              }}
            >
              Quick tour
            </button>
            <div>
              <Link href="/bible" onClick={dismissNavigation}>
                All books & translations
              </Link>
              <Link href="/strongs" onClick={dismissNavigation}>
                Greek & Hebrew lexicon
              </Link>
              <Link href="/about" onClick={dismissNavigation}>
                About Scholion
              </Link>
              <Link href="/credits" onClick={dismissNavigation}>
                Sources & credits
              </Link>
            </div>
            <p>
              A closer reading.
              <br />
              Free forever.
            </p>
          </div>
        </div>
        <div className="navigation-body" hidden={view !== "search"}>
          {(view === "search" || search.query) && <BibleSearch embedded />}
        </div>
      </div>
    </aside>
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
        <a href="/about">About</a>
        <a href="/credits">Sources</a>
        <a href="https://safehold.app/">Safehold</a>
        <a href="https://ministryway.com/">Ministry Way</a>
      </div>
      {/* Corey's other church & Bible tools and the corey.co hub. Plain followed links, same tab. */}
      <nav className="footer-family" aria-label="More church & Bible tools">
        <span className="footer-family-heading">
          More church &amp; Bible tools
        </span>
        <div className="footer-links">
          <a href="https://knowmygifts.com/">Spiritual Gifts</a>
          <a href="https://milestonemeter.com/">Milestone Meter</a>
          <a href="https://biblehistorychart.org/">Bible History Chart</a>
          <a href="https://churchwebsitestudio.com/">Church Website Studio</a>
        </div>
        <div className="footer-links">
          <a href="https://corey.co/">Built by Corey Haines</a>
          <a href="https://corey.co/projects#church-bible-tools">
            More of my projects
          </a>
        </div>
      </nav>
    </footer>
  );
}
