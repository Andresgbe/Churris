"use client";

import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions";
import {
  BagIcon,
  BodyIcon,
  CalendarIcon,
  CloseIcon,
  HomeIcon,
  LockIcon,
  MenuIcon,
  MusicIcon,
  SettingsIcon,
  WalletIcon,
  WheelIcon,
} from "@/components/icons";
import { applyTheme, readThemePref } from "@/lib/theme";

const OpenMenuContext = createContext<() => void>(() => {});

/** Abre el menú hamburguesa desde cualquier pantalla. */
export function useOpenMenu() {
  return use(OpenMenuContext);
}

const TABS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/wishlist", label: "Wishlist", Icon: BagIcon },
  { href: "/wheel", label: "Wheel", Icon: WheelIcon },
  { href: "/plans", label: "Plans", Icon: CalendarIcon },
] as const;

const MORE = [
  { href: "/churris-space", label: "Churris Space", hint: "Our song", Icon: MusicIcon },
  { href: "/private", label: "Private", hint: "Cosas que quiero hacer", Icon: LockIcon },
  { href: "/body", label: "Send", hint: "The body wheel", Icon: BodyIcon },
  { href: "/finance", label: "Finance", hint: "Who owes who", Icon: WalletIcon },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  avatar,
  account,
  children,
}: {
  avatar: ReactNode;
  account: ReactNode;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  // Con el tema en "System", seguir al teléfono si cambia a claro/oscuro.
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readThemePref() === "system") applyTheme("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <OpenMenuContext value={() => setMenuOpen(true)}>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <header className="pt-safe sticky top-0 z-20 bg-background/90 backdrop-blur">
          <div className="flex h-15 items-center justify-between px-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="icon-btn"
            >
              <MenuIcon size={24} />
            </button>
            <Link href="/" className="text-base font-extrabold tracking-tight">
              Churris
            </Link>
            <Link href="/settings" aria-label="Settings" className="flex w-11 justify-center">
              {avatar}
            </Link>
          </div>
        </header>

        <main className="pb-nav flex flex-1 flex-col px-5">{children}</main>

        <nav
          aria-label="Sections"
          className="pb-safe fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md border-t border-line bg-surface/95 backdrop-blur"
        >
          <ul className="grid grid-cols-4 gap-1 px-3 pt-2 pb-2.5">
            {TABS.map(({ href, label, Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 flex-col items-center gap-0.5 rounded-2xl py-2 text-xs ${
                      active ? "bg-sky font-bold text-ink" : "font-semibold text-muted"
                    }`}
                  >
                    <Icon />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} pathname={pathname} account={account} />
      </div>
    </OpenMenuContext>
  );
}

function Drawer({
  open,
  onClose,
  pathname,
  account,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
  account: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label="Menu"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pt-safe pb-safe flex h-full flex-col">
        <div className="flex items-center justify-between py-4 pr-3 pl-6">
          <span className="text-lg font-extrabold">Churris</span>
          <button type="button" onClick={onClose} aria-label="Close menu" className="icon-btn bg-background">
            <CloseIcon size={18} />
          </button>
        </div>

        <nav aria-label="More sections" className="flex flex-col gap-1 px-4">
          <span className="eyebrow px-2 py-1">More</span>
          {MORE.map(({ href, label, hint, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-2xl px-2 py-2.5 ${active ? "bg-tile" : ""}`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                    active ? "bg-sky" : "bg-tile"
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-bold">{label}</span>
                  <span className="text-[13px] text-muted">{hint}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto px-4 pb-1">
          <Link
            href="/settings"
            onClick={onClose}
            aria-current={isActive(pathname, "/settings") ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-2xl px-2 py-2 ${isActive(pathname, "/settings") ? "bg-tile" : ""}`}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tile">
              <SettingsIcon size={20} />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">Settings</span>
              <span className="text-[13px] text-muted">Nickname, light or dark</span>
            </span>
          </Link>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line px-6 py-3">
          <span className="min-w-0 truncate text-[13px] text-muted">{account}</span>
          <form action={signOut}>
            <button type="submit" className="min-h-11 px-1 text-[13px] font-bold">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}

/** Botón flotante de "agregar", encima de la barra de pestañas. */
export function Fab({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <div className="bottom-fab pointer-events-none fixed inset-x-0 z-10 mx-auto flex max-w-md justify-end px-5">
      <button
        type="button"
        onClick={onClick}
        className="btn-primary pointer-events-auto rounded-2xl pr-5 pl-4 shadow-[0_8px_20px_rgba(47,111,196,0.3)]"
      >
        {children}
      </button>
    </div>
  );
}
