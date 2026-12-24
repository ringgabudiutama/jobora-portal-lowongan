export default function Loading() {
  return (
    <div className="min-h-screen animate-pulse" aria-label="Memuat">
      <div className="h-16 border-b border-garis bg-white" />
      <div className="papan h-40" />
      <div className="container-page space-y-3 py-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl2 bg-garis/60" />
        ))}
      </div>
    </div>
  );
}
