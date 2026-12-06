"use client";

import { usePathname } from "next/navigation";
import { BookOpen, Search, CalendarDays, Compass, Bookmark } from "lucide-react";
import { Onboarding } from "./onboarding";
import { Appearance } from "./appearance";

const navigation = [{ href: "/bible", label: "Read", icon: BookOpen }, { href: "/search", label: "Search", icon: Search }, { href: "/plans", label: "Plans", icon: CalendarDays }, { href: "/explore", label: "Explore", icon: Compass }];
export function Header() {
  const path = usePathname();
  return <><a className="skip-link" href="#main-content">Skip to content</a><header className="app-header"><a className="brand" href="/" aria-label="Scholion Bible home"><span className="brand-mark">S<sup>*</sup></span><span className="brand-name">Scholion <span>Bible</span></span></a><nav className="desktop-nav" aria-label="Main">{navigation.map(item => <a key={item.href} href={item.href} aria-current={path.startsWith(item.href) ? "page" : undefined}>{item.label}</a>)}</nav><div className="header-actions"><a href="/library" className="icon-button" aria-label="Your library"><Bookmark size={19}/></a><Appearance/></div></header><nav className="mobile-nav" aria-label="Main">{navigation.map(({ href, label, icon: Icon }) => <a key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}><Icon size={20}/><span>{label}</span></a>)}</nav><Onboarding autoStart showTrigger={false}/></>;
}
export function Footer() { return <footer className="app-footer"><div className="footer-story"><span>A closer reading. Free forever.</span><p><a href="/about#the-name">Why Scholion?</a> A scholion is a short explanatory note beside a text. Our name reflects a simple aim: to help you read Scripture a little more closely.</p></div><div className="footer-links"><a href="/credits">Sources & credits</a><a href="/about">About</a><a href="https://safehold.app/">Safehold</a><a href="https://ministryway.com/">Ministry Way</a></div></footer>; }
