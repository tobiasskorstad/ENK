# ENK-hjelpen

Gratis verktøy for enkeltpersonforetak og små aksjeselskap. Live på https://enk-hjelpen.pages.dev.

| Side | Hva den gjør |
|---|---|
| `index.html` | Skattekalkulator (skatt, trinnskatt og trygdeavgift for 2026 og 2027), MVA-grensevarsel og fristkalender med nedlasting til `.ics` |
| `timepris.html` | Timeprisen du må ta for å sitte igjen med ønsket utbetaling etter skatt, kostnader og ferie |
| `mva.html` | Legg til eller trekk ut MVA (25, 15, 12, 0 %) og regn ut MVA-oppgjøret for terminen |
| `faktura.html` | Fakturagenerator med KID (MOD10), MVA per sats, kontroll av org.nr. og kontonummer (MOD11), utskrift til PDF og liste over sendte fakturaer |
| `enk-eller-as.html` | Sammenligner skatten for ENK, AS med lønn og AS med utbytte, fem spørsmål med anbefaling, og sjekkliste for oppstart |
| `tilskudd.html` | Oversikt over tilskudd og støtteordninger, filtrert etter hva som gjelder bedriften |

Alt kjører i nettleseren. Ingen data sendes noe sted; det brukeren skriver inn lagres i `localStorage`.

## Struktur

- `assets/style.css`: felles stil (blått tema, lys og mørk modus)
- `assets/core.js`: satser, skatteberegning, formattering, meny og bunntekst
- `assets/hot.js`: gjenoppretter skjemafelt i Claude-forhåndsvisningen, gjør ingenting ellers

Ingen byggesteg. Åpne filene direkte eller kjør `npx serve .`.

## Oppdatere satser

Alle skattesatser ligger i `SATSER` og `K` øverst i `assets/core.js`. Kilde: [regjeringen.no, skattesatser](https://www.regjeringen.no/no/tema/okonomi-og-budsjett/skatter-og-avgifter/skatte-og-avgiftssatser/skattesatser-2027/id3173438/). Fristene regnes ut i `index.html` og flyttes automatisk til neste virkedag.


## Konto, Min side og varsler

- `konto.html` er Min side: innlogging (Supabase Auth, e-post og passord), sett av-assistent, neste frister, kalenderabonnement og kontoinnstillinger.
- `assets/konto.js` lastes av `core.js` på alle sider. Når du er logget inn, synkroniseres alle localStorage-nøkler som begynner med `enkh` (unntatt de med `~`) til tabellen `profiler`.
- `assets/frister.js` har fristlogikken. En kopi ligger i `supabase/functions/kalender/`, som lager kalenderabonnementet med varsler. Endrer du fristene, oppdater begge og deploy funksjonen på nytt.
- Databaseoppsettet ligger i `supabase/migrations/`.
- Supabase-prosjekt: `enk-hjelpen` (eu-north-1), gratisplan.
