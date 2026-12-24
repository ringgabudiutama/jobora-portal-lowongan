export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-label="Memuat">
      <div className="h-8 w-56 rounded-lg bg-ink-200/70" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl2 bg-ink-200/50" />
        ))}
      </div>
      <div className="h-64 rounded-xl2 bg-ink-200/50" />
    </div>
  );
}
