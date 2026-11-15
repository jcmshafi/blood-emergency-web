"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { Menu, X } from "lucide-react";
import { useStore } from "zustand";
import { Button } from "@/components/ui/button";
import { createSidebarStore } from "@/stores/ui/sidebar-store";
import { isNavigationActive, type NavigationItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type NavigationProps = {
  label: string;
  items: readonly NavigationItem[];
  currentPath: string;
  variant?: "header" | "sidebar";
};

export function ResponsiveNavigation({
  label,
  items,
  currentPath,
  variant = "header",
}: NavigationProps) {
  const [store] = useState(createSidebarStore);
  const isOpen = useStore(store, (state) => state.isOpen);
  const setOpen = useStore(store, (state) => state.setOpen);
  const desktopRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [currentPath, setOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [setOpen]);

  function links(mobile = false) {
    return items.map((item) => {
      const active = isNavigationActive(currentPath, item);
      return (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={mobile ? () => setOpen(false) : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        </li>
      );
    });
  }

  return (
    <>
      <nav
        ref={desktopRef}
        aria-label={label}
        className={cn(
          "hidden md:block",
          variant === "sidebar" &&
            "w-60 shrink-0 rounded-lg border bg-card p-3",
        )}
      >
        <ul className={cn("flex gap-1", variant === "sidebar" && "flex-col")}>
          {links()}
        </ul>
      </nav>
      <Dialog.Root open={isOpen} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button
            variant="outline"
            className="md:hidden"
            aria-label={`Open ${label.toLowerCase()}`}
          >
            <Menu aria-hidden="true" />
            <span>Menu</span>
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              if (window.matchMedia("(min-width: 768px)").matches) {
                event.preventDefault();
                desktopRef.current
                  ?.querySelector<HTMLAnchorElement>("a")
                  ?.focus();
              }
            }}
            className="fixed inset-y-0 right-0 z-50 flex w-[min(22rem,calc(100%-2rem))] flex-col gap-5 overflow-y-auto border-l bg-card p-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-lg font-semibold">
                {label}
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="ghost" aria-label="Close menu">
                  <X aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Choose a destination. Press Escape to close this menu.
            </Dialog.Description>
            <nav aria-label={label}>
              <ul className="flex flex-col gap-2">{links(true)}</ul>
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
