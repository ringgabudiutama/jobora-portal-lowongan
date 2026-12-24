// Pengiriman email. Memakai Resend (https://resend.com) kalau RESEND_API_KEY diisi.
// Tanpa API key (mis. saat development), isi email dicetak ke console server.

type Email = { to: string; subject: string; judul: string; isi: string[]; tombol?: { label: string; url: string } };

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function renderHtml({ judul, isi, tombol }: Email) {
  const paragraf = isi.map((p) => `<p style="margin:0 0 14px;line-height:1.6;color:#2A3757">${escape(p)}</p>`).join("");
  const btn = tombol
    ? `<p style="margin:22px 0"><a href="${escape(tombol.url)}" style="display:inline-block;background:#034EAD;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">${escape(tombol.label)}</a></p>
       <p style="margin:0;font-size:12px;color:#7C879E">Kalau tombol tidak berfungsi, salin link ini: ${escape(tombol.url)}</p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F3F5F9;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:28px 16px">
    <p style="margin:0 0 16px;line-height:1"><span style="font-size:24px;font-weight:800;color:#F2742B;letter-spacing:-0.5px">jobora</span><br><span style="font-size:10px;font-weight:700;color:#034EAD;letter-spacing:2px">JOB + OPPORTUNITY</span></p>
    <div style="background:#fff;border:1px solid #D7DDE8;border-radius:12px;padding:28px">
      <h1 style="font-size:20px;margin:0 0 16px;color:#0E1B3D">${escape(judul)}</h1>${paragraf}${btn}
    </div>
    <p style="font-size:12px;color:#7C879E;margin-top:16px">Email otomatis dari Jobora. Rekrutmen resmi tidak pernah memungut biaya.</p>
  </div></body></html>`;
}

/** Kirim email. Tidak pernah melempar error supaya alur utama tidak gagal karena email. */
export async function kirimEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Jobora <onboarding@resend.dev>";
  const text = [email.judul, "", ...email.isi, ...(email.tombol ? ["", `${email.tombol.label}: ${email.tombol.url}`] : [])].join("\n");

  if (!key) {
    console.info(`\n[email:dev] Ke: ${email.to}\n[email:dev] Subjek: ${email.subject}\n${text}\n`);
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: email.to, subject: email.subject, html: renderHtml(email), text }),
    });
    if (!res.ok) console.error("Gagal kirim email:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error("Gagal kirim email:", err);
    return false;
  }
}
