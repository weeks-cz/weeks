# Vánoční dárkové poukazy – plán (2026-12-04)

Větev `feat-vanocni-darkove-poukazy` z `origin/main` (cbc89e6). Do produkce nic,
do `main` nic, PR jen jako draft.

## Cíl

Reel slibuje: „Po registraci vám zašleme dárkový voucher. Voucher stačí
vytisknout, zabalit a dát pod stromeček.“ Poukaz = **zaplacená přihláška na
konkrétní turnus**. Žádné poukazy na částku, žádné slevové kódy.

Pořadí podle toho, co zákazník opravdu potřebuje:

1. Zaškrtnutí „kupuji jako dárek“ v přihlášce + výchozí PDF poukaz v potvrzovacím e-mailu.
2. Výběr grafiky (3 varianty), jméno obdarovaného, věnování – ve formuláři před platbou.
3. Stránka poukazu `/poukaz/[token]` – změna grafiky / jména / věnování, nové stažení.
4. „Ztratil jsem e-mail“ – `/poukaz` (číslo objednávky + e-mail → poukaz znovu na e-mail z objednávky).
5. Landing `/vanoce` + „Koupit jako dárek“ na stránce termínu.

## Zjištění z kódu (proč to vypadá takhle)

- **Databáze**: lokální `.env.local` i Vercel preview míří na **sdílenou produkční
  Supabase** (projekt hubu, `qtxiwt…`). Žádná branch/lokální DB není, Docker ani
  Postgres na stroji nejsou. ⇒ Migraci **jen připravím** (`supabase/migrations/022_…`),
  neaplikuji. E2E poběží lokálně proti **in-memory napodobenině PostgRESTu**
  (skript ve scratchpadu, mimo repo) s podvrženým Comgate a Resendem.
- **Údaje o dítěti**: `registrations` má `child_birthdate`, `child_insurance`,
  `parent_address` jako `NOT NULL`, `pickup_method` s CHECKem, a čte je hub
  (detail přihlášky, tiskové PDF), cron nástupního listu a Fakturoid (adresa).
  Udělat je nepovinné = změna DB + `create_registration()` (sdílená s hubem) +
  hub + nástupní list. **Rozhodnutí: menší bezpečná varianta** – dárce vyplní
  přihlášku jako dnes (většinou kupuje rodič vlastnímu dítěti). V dárkovém režimu
  formulář u dítěte a vyzvedávání říká, že údaje jde do nástupního listu
  změnit e-mailem. Plné „dárce zadá minimum, rodič doplní přes odkaz“ = rozhodnutí
  pro Lukáše (viz Rizika).
- **Potvrzovací e-mail** jde jednou, přes atomický claim
  `confirmation_sent_at` v Comgate callbacku (`ensureConfirmationEmail`) – na
  obou cestách (legacy i `registration_payments`). Poukaz se přidá právě sem.
- **Resend** (`src/lib/email.ts`) neumí přílohy – doplním `attachments`
  (base64), Resend API je podporuje.
- **Číslo objednávky** dnes zákazník nikde nevidí (jen UUID v URL). Zavedu
  krátké číslo na poukazu.

## Datový model – migrace `022_gift_vouchers.sql` (jen připravená)

Samostatná tabulka, **beze změny `registrations` a `create_registration()`**
(sdílené s hubem, nejmenší riziko):

```sql
CREATE TABLE gift_vouchers (
  registration_id UUID PRIMARY KEY REFERENCES registrations(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,          -- 32 B náhodných, base64url (43 znaků)
  cislo TEXT UNIQUE NOT NULL,          -- číslo objednávky „W-7K3M9Q“ (bez 0/O/1/I/L)
  design TEXT NOT NULL DEFAULT 'klasik' CHECK (design IN ('klasik','skladaci','hravy')),
  recipient_name TEXT CHECK (char_length(recipient_name) <= 60),
  dedication TEXT CHECK (char_length(dedication) <= 280),
  resent_at TIMESTAMPTZ,               -- cooldown pro „ztratil jsem e-mail“
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE gift_vouchers ENABLE ROW LEVEL SECURITY;  -- bez policy: jen service role
```

- **Token uložený v čitelné podobě**, ne jako hash: odkaz „stáhnout znovu“ se
  posílá v potvrzovacím e-mailu (callback, jiný request než vznik) i při
  „ztratil jsem e-mail“ – hash by vynutil rotaci odkazu při každém poslání.
  Token pouští jen k poukazu (žádné údaje rodiče, adresa, zdraví), tabulka je
  dostupná jen service roli. Zneplatnění = přepsat `token` v DB.
- Dárek = existence řádku. Registrace bez řádku je běžná přihláška.

## Flow

1. `/vanoce` nebo stránka termínu → „Koupit jako dárek“ →
   `/registrace?term=<id>&darek=1`.
2. Formulář: na kroku 1 je přepínač **„Kupuji jako dárek“** (předvyplněný z
   `?darek=1`, jde vypnout/zapnout). V kroku 5 (shrnutí, před platbou) dárkový
   blok: 3 náhledy grafiky (radio karty, předvybraný „klasik“), jméno
   obdarovaného (nepovinné, prázdné = linka k vepsání), věnování (nepovinné,
   max 280 znaků, prázdné = linky k vepsání).
3. `POST /api/register` přijme nepovinné `darek: { design, recipient_name, dedication }`
   (zod, ořez, limity). Po úspěšném `create_registration` vloží `gift_vouchers`.
   Když vložení selže → registraci stornuje (`status='cancelled'`) a vrátí 500,
   ať zákazník nezaplatí dárek bez poukazu.
4. Platba beze změny (Comgate, záloha/plná).
5. Callback → `ensureConfirmationEmail`: když má registrace poukaz, vyrenderuje
   PDF, e-mail dostane dárkový blok (odkaz na `/poukaz/<token>`, číslo
   objednávky, tip na tisk) a **PDF v příloze**. Když render PDF selže, e-mail
   odejde i tak (s odkazem na stažení) a chyba se nahlásí – potvrzení platby
   je důležitější než příloha.
6. Stránka potvrzení `/registrace/[id]` (po návratu z Comgate) u dárku ukáže
   „Poukaz jsme poslali e-mailem“ + tlačítko stáhnout
   (`/api/poukaz/registrace/[id]/pdf?t=<HMAC>` – stejné oprávnění jako stránka).
7. `/poukaz/[token]`: náhled, údaje (tábor, místo, termín, číslo), formulář na
   změnu grafiky/jména/věnování (`PATCH /api/poukaz/[token]`), tlačítko
   „Stáhnout PDF“ (`GET /api/poukaz/[token]/pdf`). Platí jen u zaplacené
   přihlášky (`completed`/`partial`, ne `cancelled`/`refunded`), jinak hláška.
   `noindex`, `Referrer-Policy: no-referrer`.
8. `/poukaz` („Ztratil jsem e-mail“): číslo objednávky + e-mail →
   `POST /api/poukaz/znovu` → **vždy stejná odpověď** (žádné prozrazení, zda
   objednávka existuje), poukaz odejde jen na e-mail z objednávky. Rate limit
   per IP (5 / 10 min) + cooldown per poukaz (`resent_at`, 10 min).

## PDF

- `@react-pdf/renderer` (čisté JS, Node runtime, žádný Chromium – na Vercelu
  rychlé a malé). V `serverExternalPackages`.
- Fonty **Outfit** (700/800) a **DM Sans** (400/500/700), statické TTF (OFL),
  vendorované v `src/lib/poukaz/fonty/` + OFL.txt; do funkcí přes
  `outputFileTracingIncludes`. react-pdf fonty subsetuje → malé PDF.
- Varianty (`src/lib/poukaz/sablony/*`):
  - **klasik** – A4 na výšku, jednostranná, styl Weeks (indigo → tyrkys, tečkový
    rastr, logo), políčka na jméno a věnování (vyplněná, nebo linky).
  - **skladaci** – A4 na šířku, 2 strany, po přeložení A5: venku obálka
    (grafika + „Dárkový poukaz“) a zadní strana (kontakt, číslo), uvnitř
    „co dítě čeká“ + políčka. Tisk oboustranně, otočit podél krátké strany.
  - **hravy** – A4, tmavá „noční obloha“ s pixel/neon prvky a vektorovou
    ilustrací; slot na obrázek z ChatGPT.
- Ilustrace jako **vyměnitelný slot**: `src/lib/poukaz/obrazky/<design>.png`
  (když soubor existuje, použije se; jinak vektorová ilustrace). Žádné fotky dětí.
- Obsah: logo, „Dárkový poukaz“, název tábora, místo (venue + město), termín,
  „Pro:“ jméno / linka, věnování / linky, krátce „co dítě čeká“ (z
  `tabor.coSiZkusi`/perex), weeks.cz + telefon + e-mail, číslo objednávky.
  **Bez ceny.**
- Čeština: `sazba()` (nezlomitelné mezery u jednopísmenných předložek, čísel a
  jednotek), krátká pomlčka, datum „26.–30. 7. 2027“.
- Náhledy variant (PNG) pro formulář a landing se vyrenderují z PDF jednorázově
  skriptem a uloží do `public/images/poukaz/`.

## API (nové)

| Route | Metoda | Oprávnění |
|---|---|---|
| `/api/poukaz/[token]` | PATCH | token poukazu; zod; jen zaplacená přihláška |
| `/api/poukaz/[token]/pdf` | GET | token poukazu; jen zaplacená |
| `/api/poukaz/registrace/[id]/pdf` | GET | HMAC token registrace (`?t=`) |
| `/api/poukaz/znovu` | POST | číslo + e-mail; rate limit; generická odpověď |
| `/api/poukaz/nahled/[design]` | GET | jen dev/preview (vzorová data, ne DB) – pro kontrolu grafiky |

Logika mimo route handlery (testovatelná): `src/lib/poukaz/`:
`token.ts` (token, číslo, normalizace), `schema.ts` (zod pro dárek),
`data.ts` (sestavení dat poukazu z turnusu/tábora/venue), `platnost.ts`
(kdy je poukaz platný), `pdf.tsx` (render), `db.ts` (čtení/zápis přes supabase).

## Stránky

- `/vanoce` – w2 styl: tmavé záhlaví, 3 kroky („vyberte tábor → přihláška
  jako dárek → PDF poukaz do e-mailu, vytisknout“), ukázky grafik, tábory podle
  měst s tlačítkem „Koupit jako dárek“ (jen prodejné turnusy), FAQ k dárku,
  odkaz „Ztratili jste e-mail s poukazem?“. V sitemapě, s BreadcrumbSchema.
- Stránka termínu: pod hlavní CTA druhé tlačítko „Koupit jako dárek“ (outline).
- `/poukaz/[token]`, `/poukaz` – `noindex`.

## Analytika

- GA4 (přes stávající `analytics.ts`, consent-gated): `darek_prepnut`
  (zapnuto/vypnuto), `darek_design` (id), `poukaz_stazen` (zdroj), `poukaz_upraven`,
  `poukaz_znovu_odeslan`. `trackRegistrationSubmit` dostane `gift: true`.
- Meta: **žádné nové CAPI události**. InitiateCheckout/Purchase beze změny.
  Při lokálním testu je CAPI vypnuté (bez tokenu).

## Testy (vitest)

- token/číslo: formát, délka, abeceda, unikátnost ve vzorku, normalizace vstupu
  („w 7k3m9q“ → „W-7K3M9Q“).
- schema dárku: limity, ořez, neplatný design → chyba, prázdné → null.
- platnost: completed/partial platí, pending/cancelled/refunded ne.
- resend: generická odpověď, e-mail case-insensitive, cooldown.
- e-mail: dárkový blok, escapování jména/věnování, příloha v payloadu Resendu.
- PDF: render všech 3 variant s vyplněnými i prázdnými poli → platné PDF,
  rozumná velikost, rozumný čas.

## Ověření

- `npm test`, `npm run build`, lint (`npx eslint` – `next lint` v Next 16 neexistuje).
- PDF všech variant → PNG (prohlédnout: diakritika, zalomení, okraje).
- Stránky desktop + mobil (screenshoty), e-mail HTML + příloha.
- E2E lokálně: landing → termín → přihláška jako dárek → testovací platba
  (podvržený Comgate) → callback → e-mail s PDF (zachycený do souboru) →
  stránka poukazu → změna → „ztratil jsem e-mail“.
- Výstupy do `C:\dev\weeks\weeks-poukazy\nahledy\`.

## Rizika a rozhodnutí pro Lukáše

1. **Migrace 022 na produkci** musí aplikovat Lukáš (před nasazením webu).
   Bez ní registrace s dárkem selže (stornuje se a zákazník dostane chybu);
   běžná registrace funguje.
2. **Minimum údajů od dárce** (nepovinná pojišťovna/vyzvednutí, doplnění přes
   odkaz) – vyžaduje změnu DB, `create_registration`, hubu a nástupního listu.
   Odloženo.
3. **Hub** o dárcích neví (vidí běžnou přihlášku). Doplnit štítek „dárek“ do hubu.
4. **VOP**: dárek = běžná přihláška (storno podle čl. VOP, převod na jiné dítě
   e-mailem). Zvážit větu o dárcích do VOP.
5. Výchozí grafika poukazu (navrhuji „klasik“).
6. Preview Vercelu čte/zapisuje produkční DB – na preview **nic neplatit
   a neregistrovat**, dokud tam není migrace (a i pak jen testovací Comgate).
