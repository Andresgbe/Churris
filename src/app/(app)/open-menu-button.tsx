"use client";

import { useOpenMenu } from "@/components/app-shell";
import { MenuIcon } from "@/components/icons";

export function OpenMenuButton() {
  const openMenu = useOpenMenu();
  return (
    <button
      type="button"
      onClick={openMenu}
      className="flex min-h-11 items-center justify-center gap-2 rounded-[18px] border border-dashed border-line-strong text-sm font-semibold text-ink-soft"
    >
      <MenuIcon size={18} />
      More in the menu: Body, Finance
    </button>
  );
}
