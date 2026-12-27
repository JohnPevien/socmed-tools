import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Loader2,
  Lock,
  Search,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { getToolIcon } from "@/components/layout/tool-icons";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BrandProfileProvider } from "@/lib/brand-context";
import { parseToolHash } from "@/lib/share-state";
import { cn } from "@/lib/utils";
import { getToolById, searchTools, TOOL_CATEGORIES, TOOLS } from "@/tools/registry";
import type { ToolCategory } from "@/tools/types";

function useHashRoute(): string {
  const [hash, setHash] = useState(() =>
    typeof window !== "undefined" ? window.location.hash : "",
  );
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  return hash;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ToolErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="flex h-full items-center justify-center p-6">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TriangleAlert aria-hidden="true" className="size-5 text-destructive" />
                This tool hit a problem
              </CardTitle>
              <CardDescription>
                Something went wrong while loading the previewer. Your saved drafts in
                this browser are unaffected.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <a href="#/" className={cn(buttonVariants())}>
                Back to Home
              </a>
            </CardContent>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

function CenteredNotice({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <a href={actionHref} className={cn(buttonVariants())}>
            {actionLabel}
          </a>
        </CardContent>
      </Card>
    </div>
  );
}

type CategoryFilter = ToolCategory | "all";

function HomeDirectory() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const visibleTools = useMemo(
    () => searchTools(query, category),
    [query, category],
  );

  const filterOptions: { id: CategoryFilter; label: string; count: number }[] = [
    { id: "all", label: "All tools", count: TOOLS.length },
    ...TOOL_CATEGORIES.map((meta) => ({
      id: meta.id as CategoryFilter,
      label: meta.label,
      count: TOOLS.filter((tool) => tool.category === meta.id).length,
    })),
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Sparkles aria-hidden="true" className="size-3.5" />
            Mockup Studio
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Social Media Previewers &amp; Mockup Studio
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Preview posts, banners, covers, ads, and links at their real sizes
            before you publish — with character counts, fold points, and PNG
            export built in.
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock aria-hidden="true" className="size-4" />
            100% client-side. No account, no uploads — drafts and brand assets
            stay in this browser.
          </p>
        </div>

        <div className="relative mt-8 max-w-xl">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools, platforms, or tags…"
            aria-label="Search tools"
            className="h-11 pl-10 text-base"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {filterOptions.map((option) => {
            const isActive = category === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setCategory(option.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {option.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-xs tabular-nums",
                    isActive ? "bg-primary-foreground/20" : "bg-muted",
                  )}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>

        {TOOLS.length === 0 ? (
          <Card className="mt-8 border-dashed">
            <CardHeader>
              <CardTitle>Tools are on the way</CardTitle>
              <CardDescription>
                The studio shell is ready — individual previewers land here as
                they are built. Each one will appear in this directory and the
                sidebar automatically, no navigation changes needed.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : visibleTools.length === 0 ? (
          <Card className="mt-8 border-dashed">
            <CardHeader>
              <CardTitle>No tools match your search</CardTitle>
              <CardDescription>
                Try a platform name like “Instagram” or clear the filters to see
                everything.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <button
                type="button"
                className={cn(buttonVariants({ variant: "outline" }))}
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
              >
                Clear search &amp; filters
              </button>
            </CardContent>
          </Card>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTools.map((tool) => {
              const ToolIcon = getToolIcon(tool.icon, tool.category);
              const categoryMeta = TOOL_CATEGORIES.find(
                (meta) => meta.id === tool.category,
              );
              return (
                <li key={tool.id}>
                  <a
                    href={`#/tool/${tool.id}`}
                    className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Card className="flex h-full flex-col transition-shadow group-hover:shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                            <ToolIcon aria-hidden="true" className="size-5" />
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          />
                        </div>
                        <CardTitle className="pt-2 text-base">{tool.name}</CardTitle>
                        <CardDescription className="line-clamp-2">
                          {tool.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="mt-auto flex flex-wrap items-center gap-1.5 pt-0">
                        {categoryMeta ? (
                          <Badge variant="outline">{categoryMeta.shortLabel}</Badge>
                        ) : null}
                        {tool.platforms.slice(0, 3).map((platform) => (
                          <Badge key={platform} variant="secondary">
                            {platform}
                          </Badge>
                        ))}
                        {tool.platforms.length > 3 ? (
                          <Badge variant="secondary">+{tool.platforms.length - 3}</Badge>
                        ) : null}
                      </CardContent>
                    </Card>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function ToolRoute({ toolId }: { toolId: string }) {
  const tool = getToolById(toolId);
  const LazyTool: ComponentType | null = useMemo(() => {
    if (!tool) return null;
    return lazy(tool.component);
  }, [tool]);

  if (!tool || !LazyTool) {
    return (
      <CenteredNotice
        title="Tool not found"
        description={`“${toolId}” does not match any tool in the studio. It may have been renamed or removed.`}
        actionLabel="Back to Home"
        actionHref="#/"
      />
    );
  }

  return (
    <ToolErrorBoundary resetKey={tool.id}>
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            Loading {tool.name}…
          </div>
        }
      >
        <LazyTool />
      </Suspense>
    </ToolErrorBoundary>
  );
}

function App() {
  const hash = useHashRoute();
  const { toolId } = parseToolHash(hash);
  const activeTool = toolId ? getToolById(toolId) : undefined;

  return (
    <BrandProfileProvider>
      <AppShell
        activeToolId={toolId ?? null}
        currentToolName={activeTool?.name ?? null}
      >
        {toolId ? <ToolRoute key={hash} toolId={toolId} /> : <HomeDirectory />}
      </AppShell>
    </BrandProfileProvider>
  );
}

export default App;
