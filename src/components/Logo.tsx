/* eslint-disable @next/next/no-img-element */
export default function Logo({
  size = "md",
  onDark = false,
  tagline = true,
}: {
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
  /** Tampilkan tulisan "Job + Opportunity" di bawah nama. */
  tagline?: boolean;
}) {
  const dims = { sm: 30, md: 36, lg: 46 }[size];
  const textSize = { sm: "text-[1.3rem]", md: "text-[1.55rem]", lg: "text-[2rem]" }[size];
  const tagSize = { sm: "text-[0.56rem]", md: "text-[0.64rem]", lg: "text-[0.8rem]" }[size];

  return (
    <span className="inline-flex items-center gap-1.5">
      <img src={onDark ? "/logo-mark-white.png" : "/logo-mark.png"} alt="" width={dims} height={dims} className="shrink-0" />
      <span className="flex flex-col">
        <span className={`font-display ${textSize} font-extrabold leading-none tracking-[-0.02em] ${onDark ? "text-oranye-300" : "text-oranye-500"}`}>
          jobora
        </span>
        {tagline && (
          <span
            className={`mt-[3px] ${tagSize} font-semibold uppercase leading-none tracking-[0.14em] ${onDark ? "text-kobalt-100" : "text-kobalt-600"}`}
          >
            Job + Opportunity
          </span>
        )}
      </span>
      <span className="sr-only">Jobora, ke beranda</span>
    </span>
  );
}
