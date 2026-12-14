import { Skeleton } from "@/components/ui/skeleton";

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-pink-ink">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="break-words text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {description ? (
          <p className="mt-1.5 leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
export function StatePanel({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed bg-card p-7 text-center">
      <div className="max-w-md">
        <h3 className="font-heading text-lg font-bold">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}

export function RouteScreenSkeleton({ label = "Loading local content" }: { label?: string }) {
  return (
    <div aria-label={label} aria-busy="true">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="mt-4 h-10 w-3/5" />
      <Skeleton className="mt-3 h-5 w-4/5" />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
