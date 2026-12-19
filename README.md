# ENK-hjelpen

Gratis skattekalkulator og fristkalender for enkeltpersonforetak og små AS.

- **Skattekalkulator:** regner ut skatt på alminnelig inntekt, trinnskatt og trygdeavgift for overskuddet i foretaket (satser for 2026 og 2027), hvor mye du bør sette av hver måned, forskuddsskatt per termin og hvor nær du er MVA-grensen på 50 000 kr.
- **Fristkalender:** viser kommende frister for forskuddsskatt, MVA, skattemelding, aksjonærregisteroppgave, årsregnskap og a-melding, flyttet til neste virkedag ved helg og helligdag, og kan lastes ned som `.ics`.

Hele siden er én statisk fil, `index.html`, uten byggesteg.

## Oppdatere satser

Satsene ligger i objektet `S` øverst i skriptet i `index.html`. Kilde: [regjeringen.no, skattesatser](https://www.regjeringen.no/no/tema/okonomi-og-budsjett/skatter-og-avgifter/skatte-og-avgiftssatser/skattesatser-2027/id3173438/).

## Kjøre lokalt

Åpne `index.html` i en nettleser, eller kjør `npx serve .`.
