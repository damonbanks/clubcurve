"use client";

import { CalendarDays, LayoutDashboard, Menu, Upload, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import flightPath from "../app/icon.png";

type Theme = "system" | "light" | "dark";

const navigation = [
  { href: "/", label: "Performance", icon: LayoutDashboard },
  { href: "/sessions", label: "Sessions", icon: CalendarDays },
  { href: "/imports", label: "Import CSV", icon: Upload },
];

function getTheme(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

function subscribeToTheme(onChange: () => void) {
  window.addEventListener("golf-theme-change", onChange);
  return () => window.removeEventListener("golf-theme-change", onChange);
}

function serverTheme(): Theme {
  return "system";
}

function ThemePicker() {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, serverTheme);

  function changeTheme(value: Theme) {
    if (value === "system") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = value;
    }
    try {
      localStorage.setItem("golf-theme", value);
    } catch {
      // The current page can still use the chosen theme without persistent storage.
    }
    window.dispatchEvent(new Event("golf-theme-change"));
  }

  return (
    <label className="theme-control">
      <span className="sr-only">Color theme</span>
      <select
        value={theme}
        onChange={(event) => changeTheme(event.target.value as Theme)}
      >
        <option value="system">System theme</option>
        <option value="light">Light theme</option>
        <option value="dark">Dark theme</option>
      </select>
    </label>
  );
}

function NavigationLinks({
  className,
  onClick,
}: {
  className: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className={className}>
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            className={active ? "nav-link nav-link-active" : "nav-link"}
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={onClick}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 54rem)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) menu.current?.close();
    }
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <div className="page-width header-inner">
          <Link className="brand" href="/">
            <span className="brand-mark overflow-hidden" aria-hidden="true">
              <Image
                src={flightPath}
                alt=""
                width={30}
                height={30}
                unoptimized
              />
            </span>
            ClubCurve
          </Link>
          <NavigationLinks className="main-nav" />
          <ThemePicker />
          <button
            type="button"
            className="mobile-menu-trigger"
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              menu.current?.showModal();
              setMenuOpen(true);
            }}
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </header>
      <dialog
        id="mobile-navigation"
        className="mobile-menu-drawer"
        ref={menu}
        aria-labelledby="mobile-navigation-title"
        onClose={() => setMenuOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) menu.current?.close();
        }}
      >
        <div className="mobile-menu-content">
          <div className="mobile-menu-heading">
            <h2 id="mobile-navigation-title">Menu</h2>
            <button
              type="button"
              className="mobile-menu-close"
              aria-label="Close navigation menu"
              onClick={() => menu.current?.close()}
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <NavigationLinks
            className="mobile-menu-links"
            onClick={() => menu.current?.close()}
          />
          <div className="mobile-menu-theme">
            <ThemePicker />
          </div>
        </div>
      </dialog>
      <main id="main" className="page-width main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
