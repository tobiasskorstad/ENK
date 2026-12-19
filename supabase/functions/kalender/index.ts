// Kalenderabonnement for ENK-hjelpen.
// GET /functions/v1/kalender?t=<kalender_token> gir en ICS-fil med fristene som passer profilen,
// med varsel før hver frist. Kalenderappen henter fila på nytt av seg selv, så fristene holder seg oppdatert.
import "./frister.js";

const F = (globalThis as any).ENKFrister;
const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tekst = (s: string, status = 200) =>
  new Response(s, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Access-Control-Allow-Origin": "*" } });

Deno.serve(async (req) => {
  const t = new URL(req.url).searchParams.get("t") || "";
  if (!UUID.test(t)) return tekst("Mangler eller ugyldig kalenderlenke.", 400);
  const r = await fetch(`${URL_}/rest/v1/profiler?kalender_token=eq.${t}&select=innstillinger`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  if (!r.ok) return tekst("Fant ikke kalenderen akkurat nå. Prøv igjen senere.", 502);
  const rader = await r.json();
  if (!rader.length) return tekst("Denne kalenderlenken finnes ikke lenger. Hent en ny på Min side.", 404);
  const o = rader[0].innstillinger || {};
  const fra = new Date(); fra.setMonth(fra.getMonth() - 2);
  const liste = F.frister({ form: o.form, mva: o.mva, ansatte: !!o.ansatte }, fra, 16);
  if (o.settAv && o.settAvBelop > 0) {
    const kr = Math.round(o.settAvBelop).toLocaleString("nb-NO").replace(/\u00a0/g, " ");
    const d = new Date(fra.getFullYear(), fra.getMonth(), 1);
    for (let i = 0; i < 16; i++, d.setMonth(d.getMonth() + 1)) {
      liste.push({ dt: new Date(d), tag: "Sett av", tittel: `Sett av ${kr} kr til skatt`,
        tekst: "Flytt pengene til skattekontoen din. Beløpet kommer fra sett av-assistenten på Min side.",
        lenke: "https://enk-hjelpen.pages.dev/konto.html" });
    }
    liste.sort((a: any, b: any) => a.dt - b.dt);
  }
  if (o.restskatt > 0) {
    const kr = Math.round(o.restskatt).toLocaleString("nb-NO").replace(/\u00a0/g, " ");
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
    liste.push({ dt: d, tag: "Varsel", tittel: `Forskuddsskatten er for lav, rundt ${kr} kr`,
      tekst: "Med tallene dine ser det ut til at du får restskatt. Endre skattekortet på skatteetaten.no, eller betal inn tilleggsforskudd. Se Min side for detaljer.",
      lenke: "https://enk-hjelpen.pages.dev/konto.html" });
    liste.sort((a: any, b: any) => a.dt - b.dt);
  }
  const body = F.ics(liste, o.varsel || 7, "Skattefrister (ENK-hjelpen)");
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="skattefrister.ics"',
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
    },
  });
});
