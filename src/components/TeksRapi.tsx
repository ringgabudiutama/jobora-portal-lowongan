/** Tampilkan teks bebas dari form. Baris yang diawali "-", "•", "*" atau "1." dijadikan daftar. */
export default function TeksRapi({ teks }: { teks: string }) {
  const baris = teks.replace(/\\n/g, "\n").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  const pola = /^([-•*]|\d+[.)])\s+/;
  const blok: { tipe: "p" | "ul"; isi: string[] }[] = [];

  for (const b of baris) {
    if (pola.test(b)) {
      const item = b.replace(pola, "");
      const last = blok[blok.length - 1];
      if (last?.tipe === "ul") last.isi.push(item);
      else blok.push({ tipe: "ul", isi: [item] });
    } else {
      blok.push({ tipe: "p", isi: [b] });
    }
  }

  return (
    <div className="space-y-3 text-[15px] leading-[1.7] text-tinta-700">
      {blok.map((b, i) =>
        b.tipe === "p" ? (
          <p key={i}>{b.isi[0]}</p>
        ) : (
          <ul key={i} className="space-y-1.5">
            {b.isi.map((item, j) => (
              <li key={j} className="relative pl-5 before:absolute before:left-0 before:top-[0.7em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-oranye-400">
                {item}
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
