export default function AdminWorkspaceLoading() {
  return (
    <div className="admin-content space-y-5" role="status" aria-live="polite">
      <span className="sr-only">Loading admin workspace</span>
      <div className="admin-panel space-y-5">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-500/20 motion-reduce:animate-none" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="h-12 w-12 shrink-0 animate-pulse rounded-lg bg-slate-500/20 motion-reduce:animate-none"/>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-3/5 animate-pulse rounded bg-slate-500/20 motion-reduce:animate-none"/>
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-500/20 motion-reduce:animate-none"/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
