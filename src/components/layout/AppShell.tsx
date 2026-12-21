import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Aperture, Menu, Moon, Search, Sun, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBrandProfile } from "@/lib/brand-context";
import { cn } from "@/lib/utils";
import { TOOL_CATEGORIES, TOOLS, searchTools } from "@/tools/registry";
import { BrandPresetDrawer } from "@/components/shared/BrandPresetDrawer";
import { CATEGORY_ICONS, getToolIcon } from "./tool-icons";

const THEME_STORAGE_KEY = "socmed:theme";

function useTheme(): { dark: boolean; toggleTheme: () => void } {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const stored = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
      if (stored === "dark") return true;
      if (stored === "light") return false;
    } catch {
      // Fall through to the OS preference.
    }
    return (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      globalThis.localStorage?.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // Theme persistence is best-effort.
    }
  }, [dark]);

  return { dark, toggleTheme: () => setDark((prev) => !prev) };
}

interface SidebarNavProps {
  activeToolId: string | null;
  onNavigate?: () => void;
}

function SidebarNav({ activeToolId, onNavigate }: SidebarNavProps) {
  const [query, setQuery] = useState("");
  const visibleTools = useMemo(() => searchTools(query, "all"), [query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-3 pb-2">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
            className="pl-9"
          />
        </div>
      </div>
      <nav aria-label="Tools" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {TOOLS.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Tools will appear here as they are added.
          </p>
        ) : (
          TOOL_CATEGORIES.map((category) => {
            const tools = visibleTools.filter((tool) => tool.category === category.id);
            if (tools.length === 0) return null;
            const CategoryIcon = CATEGORY_ICONS[category.id];
            return (
              <div key={category.id} className="mt-4 first:mt-1">
                <p className="flex items-center gap-1.5 px-2 pb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <CategoryIcon aria-hidden="true" className="size-3.5" />
                  {category.label}
                </p>
                <ul className="space-y-0.5">
                  {tools.map((tool) => {
                    const ToolIcon = getToolIcon(tool.icon, tool.category);
                    const isActive = tool.id === activeToolId;
                    return (
                      <li key={tool.id}>
                        <a
                          href={`#/tool/${tool.id}`}
                          aria-current={isActive ? "page" : undefined}
                          onClick={onNavigate}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isActive &&
                              "bg-accent font-medium text-accent-foreground",
                          )}
                        >
                          <ToolIcon
                            aria-hidden="true"
                            className={cn(
                              "size-4 shrink-0 text-muted-foreground",
                              isActive && "text-foreground",
                            )}
                          />
                          <span className="truncate">{tool.name}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
        {TOOLS.length > 0 && visibleTools.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No tools match “{query}”.
          </p>
        ) : null}
      </nav>
    </div>
  );
}

function BrandMark({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href="#/"
      onClick={onClick}
      className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label="Socmed Tools — home"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Aperture aria-hidden="true" className="size-5" />
      </span>
      <span className="text-base font-semibold tracking-tight">
        Socmed<span className="text-muted-foreground"> Tools</span>
      </span>
    </a>
  );
}

export interface AppShellProps {
  children: ReactNode;
  activeToolId: string | null;
  currentToolName?: string | null;
}

export function AppShell({ children, activeToolId, currentToolName }: AppShellProps) {
  const { dark, toggleTheme } = useTheme();
  const { openBrandDrawer } = useBrandProfile();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground lg:flex">
        <div className="border-b p-4">
          <BrandMark />
        </div>
        <SidebarNav activeToolId={activeToolId} />
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          100% client-side · drafts save in this browser
        </p>
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground shadow-xl">
            <div className="flex items-center justify-between border-b p-4">
              <BrandMark onClick={() => setMobileNavOpen(false)} />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <SidebarNav
              activeToolId={activeToolId}
              onNavigate={() => setMobileNavOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 sm:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileNavOpen}
          >
            <Menu aria-hidden="true" />
          </Button>
          <div className="lg:hidden">
            <BrandMark />
          </div>
          {currentToolName ? (
            <p className="min-w-0 truncate text-sm font-medium" aria-live="polite">
              <span className="text-muted-foreground">Tools / </span>
              {currentToolName}
            </p>
          ) : (
            <p className="hidden text-sm font-medium lg:block">Studio</p>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={openBrandDrawer}>
              <User aria-hidden="true" />
              <span className="hidden sm:inline">Brand Profile</span>
              <span className="sm:hidden">Brand</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? (
                <Sun aria-hidden="true" />
              ) : (
                <Moon aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>

      <BrandPresetDrawer />
    </div>
  );
}

