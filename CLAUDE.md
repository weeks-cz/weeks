# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

## Project Overview

**Weeks** is a website for a weekly summer příměstský (day) IT camp for children (ages 9-15) in Prague and Karlovy Vary, operated by **Weeks s.r.o.** — not DDM Praha 6. The old catalog of weekend/one-day camp formats and per-city pages is gone: there's now a single product (Monday–Friday, 8:30–16:30 — `PROVOZNI_DOBA` in `src/lib/site.ts`) sold as **turnusy** (terms), one per city, see `src/lib/turnusy.ts`. It appeals to two audiences: parents (who pay) and teenagers (who decide if they want to attend).

The move off DDM Praha 6 now covers the whole site: `/o-nas`, `/kontakt`, `/gdpr` and `/podminky` all name **Weeks s.r.o.** (IČO 29984360) as organizer — DDM Praha 6 and HWLab survive only in code comments documenting what was removed and why. The registration backend no longer assumes DDM either: `src/lib/locations.ts` is now a 45-line city→contact map for the registration/e-mail flow (price, date, capacity and venue all belong to the turnus, not to a location), and the camp name on invoices and confirmation e-mails is derived server-side from the turnus (`getTrustedProgramName` in `src/lib/payment-pricing.ts`), not read from a DDM program catalog.

**Live URL:** https://weeks.cz
**GitHub:** https://github.com/weeks-cz/weeks (public; transferred from lxkask/weeks on 2026-05-09)

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS + custom design tokens
- **Animations**: Framer Motion (with prefers-reduced-motion support)
- **CMS**: Sanity (headless CMS) - schemas ready, studio at `/studio`
- **Hosting**: Vercel
- **Domain**: weeks.cz (DNS at subreg.cz)
- **Forms**: Formspree (admin@weeks.cz account, form ID: mrezolbj)
- **Analytics**: GA4 configured (G-9955Q5FRRX)

## Commands

```bash
npm run dev          # Start dev server at localhost:3000
npm run build        # Create production build
npm run start        # Start production server
npm run lint         # Currently broken — Next 16 removed `next lint`; needs a direct ESLint/Biome invocation instead
```

## Project Structure

```
/src
  /app
    layout.tsx              # Root layout with SEO metadata + GA4
    page.tsx                # Homepage — rozcestí (hero, topic strip, camp cards, "co máte jisté", reviews, gallery, FAQ, e-mail signup), not a program catalog
    opengraph-image.tsx     # Generated OG/Twitter share image (next/og `ImageResponse`, no static file)
    globals.css             # Global styles + Tailwind (maker-lab design tokens) — the look of the pages not redesigned yet
    redesign.css            # The November 2026 look. Every rule is scoped under `.w2`, see "Redesign (November 2026)" below
    sitemap.ts              # Dynamic sitemap (weeks.cz URLs, one entry per tábor and per turnus)
    llms.txt/, llms-full.txt/  # `/llms.txt` (llmstxt.org shape: H1, summary blockquote, H2 link lists, `## Optional` last) and its full-text version — static route handlers built from `src/lib/llms.ts`, which reads tabory/turnusy/site data, so they change with every deploy. No free-spot counts (those are live), no internal data. Guarded by `src/lib/llms.test.ts`
    not-found.tsx           # 404 page
    /api
      /waitlist/route.ts    # Interest/waitlist form API (Formspree)
      /contact/route.ts     # Contact form API
      ...                    # registration, Comgate payment, cron (nástupní list, payment reminder — see vercel.json), shop and admin routes — predate this phase, see /src/app/api
    /tabory                 # Camp listing — grouped by city, then theme, then term
    /tabory/[tema]          # One page per theme; the camp description lives HERE and nowhere else
    /tabory/termin/[slug]   # One page per turnus — date, price, venue, registration
    /darek                  # Camp as a gift, year-round — see "Dárkové poukazy"
    /oslavy                 # Kids' parties — one open offer with examples, not packages; own inquiry form, see "/oslavy" below
    /firmy                  # B2B page — three offers (kids' days for employees, workshops, partnerships) + one inquiry form, see "/firmy (phase 4)" below
    /o-nas                  # About page (team with real names) — organizer is Weeks s.r.o., see Project Overview
    /kontakt                # Contact page — same
    /gdpr                   # GDPR page — same
    /podminky               # Terms page — same
    /eshop, /registrace, /platba, /go  # Shop, registration + Comgate payment flow, QR redirects — predate this phase. `/eshop` still works but is commented out of the header and footer (team has not decided whether to run it)
    /studio                 # Sanity Studio
  /components
    /layout
      Header.tsx            # Dark top bar with three facts from data + navigation, phone contact and CTA. `vToku` = in-flow (redesigned pages); default = fixed, for pages still on the old layout
      Footer.tsx            # Footer with links, contact, legal line
    /w2                     # Building blocks of the redesigned pages (markup uses the class names of `redesign.css`)
      Ikona.tsx, text.ts, dny.ts   # Icon set + `Hvezdy`; `sazba()` non-breaking spaces for text built from data, `telefonSazba()` for a phone number (never write the NBSP by hand — it is invisible and got lost four times); day abbreviations and icons
      TaborKarta.tsx         # Camp card for one city: photo, venue, price, term rows (homepage, /tabory, "Další tábory")
      TerminRadky.tsx        # Term rows with live capacity (client) — "Vybrat" / "Obsazeno" / "Dát vědět"
      TaboryPodleMest.tsx    # Camps grouped by city with the `?mesto=` filter — `/tabory` AND the homepage (since 2026-11-24: Praha first, then KV, with the filter); `schema` prop renders the homepage `EventSchema` from the same variable (guarded by `schema-turnusy.test.ts`)
      FiltrMest.tsx          # City filter on /tabory — state lives in `?mesto=`, all cities are always in the HTML
      Rozvrh.tsx, PasFoto.tsx  # Day in six bars + expandable schedule; full-width photo with the one claim `DENNI_HARMONOGRAM` backs
      RecenzeKarty.tsx       # Reviews section: always three cards, never the review count
      Faq.tsx                # `<details>` FAQ; script only adds the height animation and "show more"
      Usp.tsx, Pas.tsx       # Emerald "Co máte jisté" strip; scrolling topic strip (topics of running camps, year/cities/age from data)
      KontaktKarta.tsx, telefon.ts  # Contact card with the generated face ("Tým Weeks", never a name) + phone-availability hook
      KontaktFormular.tsx    # `/kontakt` form (client island; the page itself is static) — posts to `/api/contact` without `typ`
      MistoFoto.tsx          # Venue photo with its credit line (`venue.foto`) + `tridaMista()` for the grid shape — term, theme and /o-nas
      EmailZajem.tsx, KupLista.tsx, Mrizka.tsx, OdkazTerminy.tsx  # E-mail signup (`/api/waitlist`), sticky bottom bar, interactive grid, tracked link
    /tabory
      TemaDetail.tsx         # Whole /tabory/[tema] body (active + chystame variant)
    /turnusy
      TerminDetail.tsx       # Whole /tabory/termin/[slug] body
      NakupniBox.tsx         # Buy box: price, deposit line, live spot state, term switcher, CTA — above the fold at 390 px
      TerminGalerie.tsx      # Photo strip on the term page
      TurnusInterestForm.tsx # Non-binding "notify me" form for turnusy that aren't bookable yet (GDPR checkbox)
      TurnusList.tsx, TurnusCard.tsx, SpotsLeft.tsx  # Old turnus grid (its `filtrMest` is still tested), live capacity hook `useTermCapacity`
    /firmy
      FirmyPoptavka.tsx      # `/firmy` inquiry form — one form, three modes via `?typ=`, posts to `/api/contact`
    /providers
      MotionProvider.tsx    # Framer Motion reduced-motion support
    /seo
      StructuredData.tsx    # Schema.org markup — `OrganizationSchema`, `LocalBusinessSchema`, `EventSchema`, `BreadcrumbSchema`; price/date read only from turnusy, never from locations.ts
      schema-turnusy.ts     # `turnusyProSchema()` — which turnusy may appear in `EventSchema` and with what `Offer.availability` (InStock/SoldOut); a turnus missing date, price or venue never renders, at any status (+ `schema-turnusy.test.ts`)
    /ui
      CookieConsent.tsx     # GDPR cookie banner
  /lib
    tabory.ts                # Tábor (theme) data + `getTabor`/`getAktivniTabory`/`zkusiSiTabora` + `DENNI_HARMONOGRAM` / `DEN_V_KOSTCE` — source of truth for theme, focus, weekly program and the daily schedule
    turnusy.ts               # Turnus data + `getTurnusy`/`getTurnus`/`isBookable` + `getTaboryTurnusu`/`getFocusTurnusu`/`getTurnusyByTabor` — source of truth for price/date/capacity
    cities.ts                # City + venue registry — `getCity`/`getVenue`
    focus.ts                 # Focus modules (3d-tisk, iot, vr, ...) — owned by the tábor, read by a turnus through it
    firmy.ts                 # `/firmy` offer content (three B2B offers) — `getNabidky`/`getNabidka`, `reference` fields intentionally empty, see "/firmy (phase 4)" below
    oslavy.ts                # `/oslavy` content — flat lists (`PRIKLADY`, `ZAJISTIME`, `POTREBUJEME`, `MISTA`), deliberately no id catalogue and no `reference` field, see "/oslavy" below
    site.ts                  # `SITE` (Weeks s.r.o., contact, legal) + shared FAQ
    locations.ts             # City → contact map (phone/e-mail) for the registration/e-mail flow only — price, date, capacity and venue belong to the turnus, not here (see the warning above `TURNUSY` in turnusy.ts)
    utils.ts                # cn() classnames utility
    analytics.ts            # GA4 + FB Pixel tracking
    ...                      # registration, Comgate payment, Fakturoid, e-mail — predate this phase, out of scope here
  /sanity
    /lib                    # Sanity client, queries
    /schemas                # CMS content schemas

/docs
  /superpowers              # Plans, specs and runbooks for work done in this repo. ROADMAP, UI/UX spec and content reference used to live here too — moved to the private weeks-internal repo, see "Repo & team workflow" below

/public
  /images/hwlab             # Older photos from the HWLab space, no longer rendered — the redesigned pages use `/images/tabor`. HWLab itself is no longer organizer or venue (see Project Overview)
  /images/tabor             # Camp photos used by the redesigned pages (see "Redesign (November 2026)" for which ones are edited)
  /images/weeks-logo.png    # Logo
  /fonts                    # Two static Bricolage Grotesque weights + OFL.txt license, vendored for opengraph-image.tsx (satori can't parse the variable Google Fonts file) — see public/fonts/README.md; the rest of the site loads fonts via next/font/google instead
  favicon.ico               # Favicon (multi-size)
  apple-touch-icon.png      # Apple touch icon
  robots.txt                # Robots rules
  site.webmanifest          # PWA manifest
```

## Product: camps (themes) and their terms

The camp is a Monday–Friday weekly příměstský (day) camp, 8:30–16:30 (arrival
8:30–9:00, pickup 16:00–16:30; the only source is `PROVOZNI_DOBA` in
`src/lib/site.ts` — VOP §18/§24 and the late-pickup fee read it too). Since
phase 6 it is described by **two entities, not one**:

| | **Tábor** (`src/lib/tabory.ts`) | **Turnus** (`src/lib/turnusy.ts`) |
|---|---|---|
| What it is | the theme — "what they do there" | the term — "when and where" |
| Owns | name, perex, description, `focus[]`, weekly program, FAQ | city, venue, date, price, capacity, `status` |
| Status | `aktivni` \| `chystame` | `TurnusStatus` (chystame/otevreno/plno/uzavreno) |
| Link | — | `taborIds: TaborId[]` |

`taborIds` is an **array even though it always holds one id today**: a turnus id
is written into `registrations.term_id` and onto issued invoices, so a week that
later runs two parallel groups must not force a data migration or a redirect of
an address that is already on an invoice.

Camps (renamed 2026-11-20 so 3D printing is in the name — parents respond to
it; the old ids 308 to the new ones in `next.config.js`):
`3d-tisk-a-elektronika` "Tábor 3D tisku a elektroniky" (`aktivni`, the whole
former `/tabor` content; was `chytre-technologie` "Tábor chytrých
technologií"), `game-dev` (`aktivni` since 2026-11-10 — Godot week led by
lektor Marek Vykysalý, programme taken from his sheet on the team Drive;
"zbraně/boj" from that sheet is worded for parents as "střely/nepřátelé") and
`umela-inteligence` "Tábor AI a chytré elektroniky" (`aktivni` since
2026-11-20, was `ai`; lektor Jakub Laštovka) and `webovy-tabor` "Tábor webových technologií" (`aktivni` since 2026-11-24, was the `chystame` "Webový tábor", same URL; lektor Filip Freusteiner, focus `weby`). Filip supplied no programme: the week (HTML → CSS → JavaScript → mobile → own link) was drafted generic on purpose (Lukáš 2026-11-24) — no editor or hosting is named until the lektor confirms one. Texts say "vlastní odkaz pro rodinu", never "zveřejnění na internetu" (parents read it as exposing the child); the FAQ "Kdo web uvidí a je to bezpečné?" promises no personal data, not in search engines, lektor check before the link is shared, link removed on request — Filip must keep those. Photo `web-deti-u-pocitacu.webp` = `fablab-ucebna.webp` with screens replaced by web code/pages (like the game-dev photo), not a shot from this camp. The AI programme follows
Jakub's concept "AI Camp – Základní koncept" in Notion (2026-11-20): each kid
builds their own solder-free AI device (ESP32-S3 with display, LEDs, buttons,
buzzer, light sensor), gives it a personality and instructions, lets it
drive the device through tools and react to the sensor, and **takes it home**
(the concept's main promise to parents). The hardware cost per kid in that
concept is internal — never on the site. The concept says 10–15; the site
keeps 9–15 like the rest (the older 12–16 is void). Every
programme carries the line "Program je orientační, lektor ho přizpůsobí
skupině." A `chystame` tábor (none since 2026-11-24) is intent only: perex and
"co si dítě zkusí", never a program, price, date or equipment; `validateTabory` rejects a
`chystame` tábor that carries a program, and an `aktivni` one without
`odnese`. A tábor can name its lektors (`lektori`, ids from `TYM` in
`tym.ts`) and its own hero photo (`fotoHera`); without one the hero has no
photo rather than borrowing the 3D-print shot.

- **Data model**: `src/lib/turnusy.ts` exports `TURNUSY` (the source of truth
  for price, date, capacity, venue and status) plus `getTurnusy`, `getTurnus`,
  `isBookable`, and — for the link to the theme — `getTaboryTurnusu`,
  `getFocusTurnusu`, `getTurnusyByTabor`. **`turnus.focus` no longer exists**;
  focus modules describe the theme, so they are read through the tábor. `src/lib/locations.ts` is no longer a parallel content source:
  after the cleanup it is a 45-line city→contact map (name, slug, and phone /
  e-mail taken from `SITE`) used by the registration and e-mail flow. There is
  no price, date, capacity, venue or program in it to read — those belong to
  the turnus.
- **Focus**: reusable content modules per **tábor**. `FocusId` in
  `src/lib/focus.ts` is `3d-tisk | iot | vr | herni-vyvoj | umela-inteligence | weby`.
  `3d-tisk-a-elektronika` uses `['3d-tisk', 'iot']` (both KV turnusy and
  `praha-2027-3d-tisk`), `game-dev` uses `['herni-vyvoj']`,
  `umela-inteligence` uses `['umela-inteligence']`, `webovy-tabor` uses `['weby']`. **VR is
  deliberately not in that list**: the equipment is not certain and Karlovy Vary
  never ran it, so the site would be promising it on the strength of nothing —
  the weekly programme confirms it, no day contains VR. The `vr` module keeps its
  content in `focus.ts` and returns by adding the id back to `focus`.
- **Age**: 9–15 (`turnus.ageRange`, `'9-15'` for every turnus).
- **Cities**: Praha and Karlovy Vary (`src/lib/cities.ts`). City is a
  *property* of a turnus, not a branch of the site — filter with
  `/tabory?mesto=<city>`, and a turnus's own URL embeds the city in the slug
  (e.g. `/tabory/termin/karlovy-vary-2027-cervenec`).
- **URLs** (three levels, the funnel a parent actually walks: city → theme → term):
  `/tabory` (listing grouped by city), `/tabory/[tema]` (the description, which
  lives here and **only** here), `/tabory/termin/[slug]` (date, price, venue,
  registration). The term is **not** nested under the theme: with `taborIds`
  being a list, a two-theme turnus would have nowhere to live, and changing a
  theme would force a 301 on an address that is already on an invoice.
- **Current data (since 2026-10-10)**: Karlovy Vary summer 2027 is **on
  sale** — `kv-2027-cervenec` (26.–30. 7.) and `kv-2027-srpen` (2.–6. 8.),
  both `otevreno`, FabLab VARY&TE (confirmed for 2027), 5 990 Kč (2026 was
  4 990 Kč), capacity 15, `minimum: { deti: 10, rozhodnemeDo: '2027-06-30' }`.
  Praha game dev is **on sale since 2026-11-10** — `praha-2027-herni-vyvoj`
  (12.–16. 7.), ZŠ Břečťanová (`zs-brectanova`, Praha 10, confirmed), same
  price, minimum and záloha as KV. Since 2026-11-20 also on sale:
  `praha-2027-3d-tisk` (19.–23. 7., ZŠ Chvaletická in Praha 9 – Lehovec,
  `zs-chvaleticka`, **capacity 31** = PCs in the classroom; the school
  confirmed the booking by e-mail, the contract is still to be signed; the
  venue photo is the school's sports ground from Wikimedia Commons, CC BY-SA
  4.0, credited under it) and `praha-2027-umela-inteligence` (26.–30. 7., ZŠ
  Břečťanová, capacity 15). Since 2026-11-24 also `praha-2027-webove-technologie` (26.–30. 7., ZŠ Břečťanová, capacity 15) — the same week as the AI camp: the school gives two classrooms of 15 and both run side by side. The Praha placeholder `praha-leto-2027` became
  `praha-2027-3d-tisk`; its URL 308s there. The placeholder
  `kv-leto-2027` was split into the two real terms; its URL 308s to
  `/tabory?mesto=karlovy-vary`. `isBookable(turnus)` is what flips a card
  from the "notify me" form to the "Přihlásit dítě" CTA.
- **Minimum participants**: `turnus.minimum` (optional) carries the number
  and the decision date; the rule itself (merge into the fuller term, or
  move / full refund within 10 working days) lives in VOP čl. 22. The term
  page prints the numbers next to the CTA. Every `otevreno` turnus must have
  one (`turnusy.test.ts`).
- **Live capacity** (`SpotsLeft.tsx`): the count is hidden while more than
  `UKAZAT_VOLNA_MISTA_OD` (10) spots are left — "15 of 15 free" read as
  nobody wanting it. At ≤10 an amber "Zbývá X míst", at 0 "Obsazeno" and the
  CTA turns into the interest form. Same rule on `/tabory` cards and the term
  page (`NakupniBox`).
- **What's in the price**: `V_CENE` / `MIMO_CENU` in `src/lib/site.ts`, read
  by the term page and VOP čl. 20. Snacks are NOT included. What the child
  takes home differs per tábor (`tabor.odnese`: 3D prints vs. their own
  game) — `vCeneTabora(tabor)` appends it; never put it back into the
  global list. The same goes for the term-page gallery
  (`FOTKY_PODLE_TABORA` in `TerminDetail.tsx`), the products shown on the
  theme page (`tabor.vyrobky`) and the venue's equipment line
  (`venue.vybaveni`).
- **Health data consent** (čl. 9 GDPR): separate `health_consent` checkbox,
  required only when `child_health_notes` is filled; enforced client-side and
  in `registrationSchema` (`healthConsentChybi`). Stored by migration 019.
- **Invoices**: Weeks s.r.o. has its own Fakturoid since 2026-10-11 (slug
  `weeks`, tarif Na lehko, neplátce DPH, 1 500 API requests/month ≈ 300
  invoices). `FAKTUROID_*` are set for **Production only** — a preview has
  none, so a test payment there issues no invoice. The Comgate callback
  issues a paid invoice and Fakturoid e-mails it using the account's
  "Faktura" template; bank account, footer (OR zápis), numbering and logo
  come from the account settings, not from code. The copy promises the
  invoice "do 14 dnů od platby" as a buffer for a failed call
  (`fakturoid_invoice_id` stays NULL → issue it by hand). Never point it at
  Lukáš's OSVČ account (slug `lukaskubik2`, 2026 invoices): money goes to
  the s.r.o. Comgate shop. weeks-hub still reads the OSVČ account for its
  invoice preview — it needs to pick the account per registration before
  the first 2027 invoice matters there.
- **Camp name on invoices/e-mails**: `RegistrationForm` writes
  `turnus.taborIds[0]` (a tábor id like `'3d-tisk-a-elektronika'`) into the
  registration's `program` field, but nothing downstream trusts that field —
  invoices, confirmation e-mails, the payment reminder and the nástupní list
  all derive the camp name server-side from `term_id` via
  `getTrustedProgramName` (`src/lib/payment-pricing.ts`), which names it after
  the tábor ("Letní příměstský tábor (3D tisk a elektronika)"), not after a list
  of its focus modules. The stored
  `program` value survives only as a fallback for old registrations whose
  turnus is no longer in `TURNUSY`. See the comment above `TURNUSY` in
  `src/lib/turnusy.ts`.
- **Structured data**: `/tabory/termin/[slug]` carries `EventSchema` — but only for
  a turnus `turnusyProSchema()` (`src/components/seo/schema-turnusy.ts`)
  clears: date, price and venue all set, status `otevreno` or `plno`. A sold-out
  turnus (`plno`) still renders, as `Offer.availability: SoldOut` — it doesn't
  just disappear like a `chystame` turnus does. Both KV 2027 turnusy are
  `otevreno` and emit an `Event`; Praha (`chystame`) does not. `/tabory`,
  `/tabory/[tema]`, `/tabory/termin/[slug]`, `/o-nas`, `/kontakt`, `/oslavy`
  and `/firmy` all carry `BreadcrumbSchema` matching the visible breadcrumb
  trail (since wave 2 of the redesign every one of them shows it on-page).
  **Where the JSON-LD lives**: a server layout, but only when that layout has
  no child routes. `/o-nas`, `/kontakt` and `/oslavy` render it from
  `layout.tsx`; `/firmy` from its `page.tsx`.
  Everything under `/tabory` renders it from its own `page.tsx`, because
  `/tabory/layout.tsx` wraps all three levels — putting a breadcrumb there
  would emit two conflicting `BreadcrumbList` blocks on every theme and term
  page. `/tabory/layout.tsx` therefore carries metadata only.

### Redirects (old structure → `/tabory`)

Defined in `next.config.js` `redirects()` — permanent, not app routes (Next
emits 308 for `permanent: true`):
- `/program`, `/tabor-chytrych-technologii`, `/tabor-3d-tisk`, `/tabor-iot`, `/kveten` → `/tabory`
- `/tabor` → `/tabory`, `/tabor/:slug` → `/tabory/termin/:slug` (the one-page
  detail that phase 6 replaced; it was never in the index, it lived only on
  `feat/web-2027`)
- `/vanoce` → `/darek`
- `/karlovy-vary`, `/karlovy-vary/letni-primestsky`, `/karlovy-vary/tabor-chytrych-technologii` → `/tabory?mesto=karlovy-vary`
- `/karlovy-vary/o-nas`, `/karlovy-vary/kontakt`, `/karlovy-vary/gdpr`, `/karlovy-vary/podminky` → their Prague equivalents

Every rule points straight at its final address — no rule may target one that
redirects again.

## Design System

### Colors (Tailwind) — each carries a role, not a mood

A colour may only be used **in its role**. Before phase 6 the palette had no
rule: four fifths of the site were two neutrals and amber appeared eleven times
in total, while `accent` and `trust` showed up at random, so a reader could not
read them as a system. If a colour does not fit the role, it is not used.

| Colour | Role | Where |
|---|---|---|
| `cta-*` (amber) | action and state | primary buttons, `CHYSTÁME` badge, "zbývá X míst", ticker strip, closing CTA |
| `accent-*` (cyan) | technology | camp themes, the bar on a theme card, icons in the kids' section, grid cells on dark |
| `trust-*` (emerald) | a parent's peace of mind | the "Co máte jisté" strip — small groups, first aid, 8:30–16:30 |
| `primary-*` (indigo) | the brand's base | grid, links, grid cells on light |
| `ink` / `paper` | surface and text | everywhere else |

### Section rhythm

Two adjacent sections must be separated — **either by a change of background
or by `border-y`**. Two sections sharing a background with no line between them
is a bug: that is how `section-padding` twice over produced ~192 px of empty
cream with nothing to hold on to.

**Every page carries at least one dark (`bg-ink`) block** as an anchor.

**Load-bearing text never hides behind an animation.** Animate `y`, not
`opacity` (and never a clip mask), for an H1, perex or CTA — otherwise the page
is blank whenever the animation does not run: a frozen background tab, a JS
error, slow hydration.

**This applies to every `whileInView` reveal, not just headings** (tightened
2026-09-22). `initial={{ opacity: 0 }}` is written into the HTML the server
sends, so the content is genuinely invisible — not merely un-animated — until
hydration finishes and the IntersectionObserver fires. Scrolling fast was enough
to catch camp cards and the "Další témata" section rendering blank.
`src/components/scroll-animace.test.ts` reads the source files and fails on any
line where `whileInView` meets `opacity`; a single component cannot police a
rule that spans components.

### Component Classes
- `btn-primary` - Main CTA button (amber)
- `btn-secondary` - Secondary button (indigo)
- `btn-outline` - Outline button
- `section-container` - Max-width container
- `section-padding` - Vertical section padding
- `heading-1/2/3` - Typography
- `text-gradient` - Gradient text

## Key Requirements

### Design Guidelines
- Modern, high-tech visual style with animations
- Professional appearance (not like a student project)
- Appeals to teenagers (not generic)
- Formal tone ("vykani") for parent-facing content
- Technical terms explained accessibly

### Target Audience
1. **Primary**: Parents - trust quality, safety, educational value
2. **Secondary**: Teenagers (13-15) - find it cool/engaging
3. **Tertiary**: the venues a turnus runs in (`src/lib/cities.ts`) - professional representation. They are venues, not partners. FabLab VARY&TE (ran the 2026 camp) **confirmed summer 2027** and is the venue of both KV turnusy since 2026-10-10 — a venue we rent, not a partner. Praha: ZŠ Břečťanová (game dev, 2027) is a school we rent, not a partner. This repo is public; don't write a partnership into it.

### Language
All user-facing content is in Czech. Code/docs can be in English.

## Current Status

**Structural rebuild (Weeks s.r.o. as operator)**: Complete across the whole site — the product/marketing pages (`/`, `/tabory`, `/tabory/[tema]`, `/tabory/termin/[slug]`) as well as `/o-nas`, `/kontakt`, `/gdpr` and `/podminky` all describe Weeks s.r.o. as organizer; DDM Praha 6 and HWLab remain only as historical code comments explaining what was removed. `/firmy` (linked from the header, footer and the homepage's Rozcesti section) is built — see "`/firmy` (phase 4)" below.
**Status**: Registration for Karlovy Vary summer 2027 is **live since 2026-10-10** (two terms, see "Current data" under Product). Praha game dev (`praha-2027-herni-vyvoj`) is on sale since 2026-11-10, Praha 3D tisk (`praha-2027-3d-tisk`) and AI (`praha-2027-umela-inteligence`) since 2026-11-20, Praha web (`praha-2027-webove-technologie`) since 2026-11-24.
**Phase 5 (structured data, rescued focus-module content, dead analytics) is done** — see "Phase 5" below.
**Phase 6 (camps as a category, visual system) is done** — see "Phase 6" below.
**Founder feedback on phase 6 is worked in (2026-09-22)**: scroll reveals animate
`y` only (see "Design System" below), the homepage's kids' section shows planned
camps too and every tile links to its own camp, VR left the running camp's focus,
FabLab dropped to a past reference, the e-shop is hidden from navigation and
`/oslavy` was added — see "`/oslavy`" below.

### Redesign (November 2026)

The homepage, `/tabory`, `/tabory/[tema]` and `/tabory/termin/[slug]` (wave 1),
`/o-nas`, `/kontakt`, `/oslavy` and `/firmy` with their four forms (wave 2),
the registration form, its confirmation page, `/platba/[id]`, `/gdpr`,
`/podminky` and the 404 (wave 3), plus the header and footer of every page,
carry a new look. Wave 1 was designed and approved as a clickable prototype
outside this repo and then ported page by page; waves 2 and 3 had no
prototype — they were built here from the same stylesheet.

- **Scope.** All of it lives in `src/app/redesign.css`, every selector prefixed
  with `.w2`. A redesigned page renders `<Header vToku />` and
  `<main id="obsah" className="w2">`; its markup uses the stylesheet's class
  names, not Tailwind. Only the e-shop (hidden from navigation) keeps the
  Tailwind layout with the fixed header (`Header` without `vToku`). Every page,
  the e-shop included, has `<main id="obsah">`, because the header's first
  element is a "Přeskočit na obsah" link pointing there.
  **Edit `redesign.css` by hand** — it was generated from the prototype once
  and is the source of truth now.
- **Wave 3 changed the look, not the flow.** Registration validation, the
  `/api/register` payload, payment start, the confirmation polling and
  analytics events are the same code as before; the legal pages' text is the
  same word for word (checked against the render before the change). Wave 3
  building blocks are in the block "Vlna 3" at the end of `redesign.css`:
  `postup` (step bar in the dark header — not `kroky`, that is the term page's
  "how to sign up"), `objednavka` + `souhrn` (form next to a camp summary on
  desktop), `volba-karta` (radio as a card), `udaje`, `stav-ikona` /
  `stav-stitek`, `pravni` + `PravniObsah` (legal text with a table of
  contents). The contents list (`OBSAH` in each legal page) is written by
  hand next to the text; `src/app/pravni-obsah.test.ts` fails when it stops
  matching the sections.
- **Wave 2 building blocks** sit in the block "Vlna 2" at the end of
  `redesign.css`: `rozcesti` (link tiles on dark), `karty`/`karta`, `lide`/`clen`
  (team), `prubehy` (a party hour by hour), `formular` (the form card) and
  `zaver-form` (amber closing block with a form). A colour is applied through a
  role class (`r-amber`, `r-cyan`, `r-emerald`, `r-indigo`), not written into
  the component — the roles are the ones under "Design System".
- **The four forms share one shape** (`formular` > `form` > `pole`, `souhlas`,
  `hlaska`): contact, party inquiry, company inquiry and the interest form on a
  `chystame` term. Consent is enforced by `required` on the checkbox, not by
  disabling the button — a disabled button cannot say what is missing. What
  each one sends is unchanged from the old layout.
- **Colour roles and section rhythm from "Design System" still hold**; the new
  stylesheet implements them under its own class names (`dark`, `amber`,
  `sec-tint`, `bez-linky`…).
- **Scripts add, they never reveal.** The grid, the FAQ animation, the city
  filter and "show more" run in small client components; the server HTML holds
  the full content. Without JavaScript every question, city and term is there.
- **Content rules that are easy to break:**
  - Reviews show "5,0 z 5 na Google", **never the number of reviews**, always
    three cards. A camp that has not run yet says so above them
    (`tabor.poznamkaKRecenzim`); a review tagged with another camp is not
    shown on its page (`recenzeProTabor`).
  - The face in the header and on the contact card is **generated**. It is
    never named — the card says "Tým Weeks". No real person's face goes there
    without that person's consent.
  - `gd-deti-u-pocitacu.webp` and `skupina-terasa-2.webp` are **edited
    photos** (screens, one child replaced). Alt texts describe what is
    visible; nothing calls them a shot from the game camp. A child without
    consent must not appear on the site.
  - A venue photo (`venue.foto`) is our own picture, or someone else's with
    its author credited under it (`foto.zdroj`). The ZŠ Břečťanová panorama
    comes from the school's website and went live 2026-11-12 on Lukáš's
    decision, credited but without the school's written consent — ask for it,
    or swap in our own shot of the classroom.
  - The photo band on a theme page has two shapes: a full-bleed crop
    (default) and `fotoPas.celek` — a group photo shown whole next to the
    text, so nobody at the edge (a lecturer, the kids in front) is cut off.
  - `TELEFON_HODINY` in `site.ts` (Mon–Fri 9–17, Prague time, set
    2026-11-12 on Lukáš's request) drives the green/grey dot and "Jsme na
    telefonu" / "Teď offline, ozveme se" in the header and on the contact
    card. It is a promise to the visitor — change it when the hours change;
    `null` hides the dot.
  - The effective date of `/podminky` and `/gdpr` lives in `PRAVNI_ZNENI`
    (`site.ts`); the header chip and the closing line both read it (they had
    drifted apart: 10 Oct on top, 16 Sep at the bottom). Move `ucinnost` on
    every change of substance to the text, `aktualizace` on wording-only edits.
  - Texts built from data go through `sazba()`; short day names
    (`den.kratce`), day summaries and schedule tiles have length limits in
    `tabory.test.ts`, because cards standing side by side must keep the same
    number of lines.

### Dárkové poukazy (`/darek`, `/poukaz`)

Built 2026-12-04 on `feat-vanocni-darkove-poukazy`, plan in
`docs/plans/2026-12-04-darkove-poukazy.md`. A voucher **is a paid
registration** for one specific turnus — no amount vouchers, no discount codes.

- **Data**: table `gift_vouchers` (migration `022`, 1:1 with `registrations`,
  `ON DELETE CASCADE`). `registrations` and `create_registration` are untouched
  — the hub shares them. Migration must run **before** the web deploy: without
  it a gift registration is cancelled with a 500, a normal one still works.
- **Two identifiers**: `token` (32 random bytes, base64url, 43 chars) is the
  secret in `/poukaz/<token>`; `cislo` (`W-XXXXXX`, no 0/O/1/I/L) is the human
  order number. The number alone never shows or sends anything.
- **Valid** when `payment_status` is `completed` or `partial` and the
  registration is not cancelled (`src/lib/poukaz/platnost.ts`) — a záloha is
  enough to get the voucher.
- **"Ztratil jsem e-mail"** (`/poukaz`, `/api/poukaz/znovu`): always the same
  answer, sends only to the order's own e-mail, IP limit 5/10 min and a 10 min
  cooldown per voucher (`resent_at`).
- **PDF**: `@react-pdf/renderer` (`serverExternalPackages`), fonts and images
  in `src/lib/poukaz/{fonty,obrazky}` traced via `outputFileTracingIncludes`.
  Three designs (`klasik` default, `skladaci` A5 fold, `hravy`). **No price on
  the voucher.** Text from data goes through `sazbaPdf()` (U+2060 is not in
  the fonts); a `\n` inside `<Text>` falls back to Helvetica — use `Radky`.
  `npx tsx scripts/poukaz-nahledy.tsx <dir>` renders every variant.
- **Editions** (2026-12-29): `gift_vouchers.design` has a CHECK on the three ids
  (`klasik`, `skladaci`, `hravy`) — **never add a new id without a migration**,
  every gift order would fail. A new look is an *edition* of the same three
  layouts: `celorocni` (everything sold now) and `vanocni` (vouchers issued in
  December 2026, must keep rendering; don't delete its images from
  `src/lib/poukaz/obrazky` or `public/images/poukaz`). The edition is read from
  the last character of the token (`edicePodleTokenu`): new tokens end with `C`,
  which a plain 32-byte base64url token can never do. Rewriting a token by hand
  → keep its last character.
- Analytics: GA only (`darek_*`, `poukaz_*`), no new Meta events. GA events go
  through `posliGA` in `analytics.ts`, which waits for `dataLayer` — calling
  `sendGAEvent` directly from a mount effect loses the event.
- **`/darek`** is the year-round page (birthday, name day, school report, just
  because). It was `/vanoce` until 2026-12-29; that address 308s here with its
  query (ads, sent e-mails). Linked from the footer and one line on `/tabory`,
  deliberately not from the header.
- **It must not look like the camp listing** (Lukáš 2026-12-04). Order:
  hero → camps by city (`components/darek/DarkoveTabory`, compact gift
  cards, not `TaboryPodleMest`) → how it works in 3 steps → the three voucher
  designs → FAQ. Own fonts (Outfit + DM Sans via `next/font`, like the PDF),
  dark indigo hero with the printed voucher tied with a ribbon; CSS block
  "/darek" at the end of `redesign.css`, classes prefixed `v-`. "Stačí i
  záloha" is computed from the turnusy (`revalidate` daily).
- **Voucher wording**: the playful design uses the same words as the others
  (Pro, Věnování, Co dítě na táboře čeká, Odnese si) — "Hráč", "Odemčeno na
  léto", "Mise" were rejected; `pdf.test.ts` guards it. Never `objectFit:
  'cover'` in react-pdf: it scales without clipping and the image spills over
  the page (that was the foldable voucher's overflow) — crop the file to the
  box's aspect instead. A 60-char name shrinks (`velikostJmena`).

### Rozepsaná přihláška (`ROZEPSANA_PRIHLASKA`, off by default)

After step 1 of the registration form the parent's contact is saved so they can
finish later from an e-mail. Built 2026-12-29, **off** until migration `023` has
run and a lawyer has confirmed the legal basis. Rules live in
`src/lib/rozepsana/pravidla.ts`, everything else next to it.

- **A draft is not a registration.** Own table `registration_drafts`, no spot,
  no payment, not in the hub, no analytics event. `registrations` and
  `create_registration` are untouched. Only the parent's name, e-mail,
  phone, the term and the gift switch are stored; there is no column for the
  billing address or the child, keep it that way.
- **The switch** is `ROZEPSANA_PRIHLASKA=1`; `/registrace` and `/gdpr` read it
  at build time, so a change needs a redeploy. The code refuses it on Preview
  (previews share the production database and Resend). Off = no notice, no
  writes, no e-mails; only the delete link and the 30-day purge keep working.
- **E-mails** go out from one daily cron (`/api/cron/rozepsane`, 16:00 UTC): the
  first after 3+ hours of inactivity, one reminder 3+ days later.
  `registration_draft_emails` keys sends by an HMAC of the address and outlives
  a deleted draft, so one address never gets more than two in 30 days.
- **Tokens** are minted when the e-mail is sent, the database holds only
  SHA-256. The token sits after `#` and an inline script strips it before
  analytics loads; never move it into the path or query. The browser's own key
  can overwrite and delete a draft, never read it.
- **Never log the error text** from these queries or from Resend, it can carry
  the address. Report the code only.
- The save is fire-and-forget: a failure must never block or slow the form.
- `db.integrace.test.ts` runs only against a local Postgres + PostgREST
  (`ROZEPSANA_TEST_URL`); mocks missed a real PostgREST quirk here, so run it
  after any change to `db.ts`.

### `/oslavy`

Kids' parties and events, live since 2026-09-22. Spec:
`docs/superpowers/specs/2026-09-22-oslavy-design.md`.

Parents asked for this on their own before the site offered it anywhere; the
nearest page, `/firmy`, addresses HR departments about employee benefits, so a
parent shopping for a tenth birthday did not recognise themselves in it.

- **One open offer, not a catalogue.** `src/lib/oslavy.ts` exports flat lists
  (`PRIKLADY`, `ZAJISTIME`, `POTREBUJEME`, `MISTA`) — deliberately **not** a
  `Record<Id, …>` like `firmy.ts`. Fixed packages would have to state how they
  differ (length, number of children, price) and none of those is confirmed;
  an example promises nothing.
- **Nothing is claimed that cannot be shown.** No price (there is no price
  list), no references or counts (**no party has taken place yet**, confirmed
  2026-09-22), no age range (the programme adapts; age is settled in the
  inquiry), no named venue. `oslavy.test.ts` enforces all of it.
- **Own `form_type`.** `OslavaPoptavka` posts to `/api/contact` with
  `typ: 'oslava'`, which the parser turns into `formType: 'oslavy'`
  (`contact-payload.ts`). Same pre-deploy dependency as `/firmy` — see below.
- **The date field is free text, not `<input type="date">`**: a parent often
  knows "sometime mid-June", and a datepicker would force them to name a day
  that is not settled yet.
- Navigation order is `Tábory · Oslavy · Pro firmy · O nás · Kontakt · Učebna`.
  The homepage tile it once had (in `Rozcesti`) went away with the November
  2026 redesign; the header and footer links remain.

### `/navody`

Guides for parents, teachers and kids that lead to učebna and the camps.
`src/lib/navody.ts` is the registry (index page, metadata, `Article` JSON-LD,
sitemap and `llms.txt` read it); the text of each guide lives in
`src/app/navody/<slug>/page.tsx` as sections for `NavodStranka`. Text goes
through `Text`/`P` (`**bold**`, `` `code` ``, `[link](url)`), which applies the
non-breaking spaces. Claim only what a lesson or a linked source backs. `KURZ`
mirrors the lessons in weeks-iot — nothing checks that the two agree. The
night-light guide waits in a draft PR until it is tested on a real board. Links to učebna go through `doUcebny()` (UTM). The older
NFC guide is **not** here: it runs on klicenka.weeks.cz (weeks-iot,
`archive/iot-v1`) and is `noindex`.

### `/firmy` (phase 4)

Phase 4 is done. `/firmy` is a real, statically-generated page: three B2B offers
(`src/lib/firmy.ts` — days for employees' kids, workshops for teams, partnerships),
each stating what Weeks provides vs. what the company needs to provide, plus one
shared inquiry form (`FirmyPoptavka`) that posts to `/api/contact` with a `typ`
field. A valid `typ` makes the parser set `formType: 'firmy'`
(`src/app/api/contact/contact-payload.ts`); the route then sends that to weeks-hub
as `form_type` (`src/app/api/contact/route.ts`) — **weeks-hub must recognize that
value or it silently drops the inquiry; that's a pre-deploy check, not a repo
task.** The same now applies to `oslavy`. The route logs a non-OK hub response
instead of failing the inquiry, so that check has something to look at.

What that failure looks like matters: the inquiry goes to **Formspree first**
and is synced to the hub second, so an unknown `form_type` loses no data — the
e-mail still arrives at admin@weeks.cz. What it loses is the record in the hub,
silently, because the parent sees a confirmation either way. Hence a deploy-time
check rather than a test.

**Weeks has not fulfilled a single corporate booking yet.** There is no price
list, and the `reference` field on every offer in `src/lib/firmy.ts` is
intentionally empty. Do not fill in a reference, a price, or a count of
companies served anywhere in this repo without the founder supplying the real
number.

The page used to *say* so, in a paragraph called `PARTNERSTVI_ZATIM` ("we have
not closed a single partnership yet"). **It was removed on 2026-09-22** — the
founder judged that it weakened the offer more than the silence it replaced.
The lesson is recorded because it recurs: an empty `reference` field reads as a
gap waiting to be filled, and what filled it was an apology. Missing references
are handled by saying nothing, which is why `src/lib/oslavy.ts` has no
`reference` field at all.

The three venue tiles under "Kde to proběhne" are now **two**: "in our own
space" claimed a workshop Weeks does not own, and "in a partner space" named
FabLab VARY&TE, which has signed nothing.

### Phase 5 (structured data, rescued content, analytics cleanup)

_Historical record, like "Phase 6" below: the decisions hold, but the component
names (`ProjectGallery`, `ProRodice`, `ProDeti`, `ContactSection`…) belong to the
layout the November 2026 redesign replaced — see "Redesign (November 2026)"._

Phase 5 is done. It picked up what phase 4 deliberately left out:

- **Structured data**: `EventSchema` and `BreadcrumbSchema`
  (`src/components/seo/StructuredData.tsx`) now render on the turnus page
  (`/tabory/termin/[slug]` since phase 6); `BreadcrumbSchema` also on
  `/tabory`, `/o-nas`, `/kontakt` and `/firmy`. See
  "Structured data" under "Product: turnus-based summer camp" above for what
  gates a turnus into `EventSchema` and where each page's JSON-LD lives.
- **Rescued focus-module content finally renders**: `printers`, `hardware`,
  `gallery` and `faq` (`src/lib/focus.ts`, pulled out of the deleted one-day
  pages back in phase 2) are now shown on the camp page (`/tabory/[tema]`
  since phase 6). `ProjectGallery` no longer carries its own hardcoded list of
  six images — the page builds its items from the tábor's focus modules.
- **`analytics.ts` cleanup**: six functions from the deleted weekend/one-day
  formats — dead since that catalog was removed, called from nowhere — are
  gone, including two that sent the old, now-wrong prices as GA/Meta
  conversion `value`. `/firmy` inquiries are now measured:
  `trackFirmyPoptavka` fires `firmy_poptavka_submit` (GA only, no conversion
  value) with the submitted offer's id as a dimension, not its heading text,
  so the event survives future copy changes.

### Phase 6 (camps as a category, visual system)

Phase 6 is done. Spec:
`docs/superpowers/specs/2026-09-21-web-2027-faze-6-tabory-a-vizual-design.md`,
plan: `docs/superpowers/plans/2026-09-21-web-2027-faze-6-tabory-a-vizual.md`.

- **Two entities instead of one.** `src/lib/tabory.ts` holds the theme; the
  turnus points at it through `taborIds`. `turnus.focus` is gone. See "Product"
  above.
- **Three levels of URLs** replace the one-page `/tabor`: `/tabory`,
  `/tabory/[tema]`, `/tabory/termin/[slug]`. The description lives on the
  theme and **is not repeated on a term page** — otherwise several nearly
  identical pages would compete and a search engine would pick one itself.
- **Visual system from variant B** (built and approved on the throwaway route
  `/nahled/b`, deleted at the end of the phase): colour roles and section
  rhythm, now recorded under "Design System" above.
- **Homepage**: dark hero with a group photo in an offset amber frame; the
  interactive grid moved out of the hero into the kids' section (`ProDeti`,
  `src/components/ui/MrizkaSekce.tsx`); the six-tile `USPSection` split into
  `ProRodice` (emerald, verifiable facts) and `ProDeti` (dark cyan, content
  read from the running tábor's focus modules); a full-width camp photo
  between them; `ContactSection` became the amber closing block and **kept**
  its e-mail form — it is the only contact capture on the homepage.
- **Removed**: `KdeASKym` (dissolved — venues → `/tabory` next to their city,
  team → `/o-nas` where it was a duplicate, 1:5 / first aid / capacity →
  `ProRodice`, phone + e-mail → already in `ContactSection` and the footer),
  `KVRegionNudge` and `/api/geo` (city is a filter now, both turnusy are
  equally `chystame`), `USPSection`, `src/app/nahled/**`.
- **Buttons**: `btn-primary`, `btn-secondary` and `btn-outline` carry `gap-2`;
  24 hand-written `ml-*`/`mr-*` margins on icons inside buttons are gone. Do
  not add one back — the gap belongs to the button.

### Social Media (December 2024)
- [x] Instagram: @weeks.cz (bio complete)
- [x] Facebook: Weeks - It kempy pro děti (page created)
- [ ] Facebook Pixel - set up when ready for ads
- [ ] FB + IG accounts linked in Meta Business Suite

### Pending (blocked or future)
- [ ] Facebook Pixel - when ready for ads
- [x] Real phone number: +420 703 046 440 (confirmed April 2026)
- [x] Summer 2027 KV turnusy confirmed and on sale (2026-10-10)
- [x] Praha 2027 game dev turnus (2026-11-10, ZŠ Břečťanová)
- [x] Praha 2027 3D tisk (ZŠ Chvaletická) and AI (ZŠ Břečťanová) turnusy (2026-11-20)
- [x] Praha 2027 web turnus (2026-11-24, ZŠ Břečťanová, second classroom) + handover protocol; our own classroom photo could replace the Commons shot on `zs-chvaleticka`
- [x] Fakturoid for Weeks s.r.o. (2026-10-11, before the first 2027 payment — no backfill needed)
- [ ] weeks-hub invoice preview: pick OSVČ vs s.r.o. Fakturoid account per registration
- [ ] Terms (turnusy) editable from weeks-hub instead of `TURNUSY` in code

## Environment Variables

### Vercel (configured)
```
NEXT_PUBLIC_FORMSPREE_ID=mrezolbj        # Waitlist + Contact forms (admin@weeks.cz)
NEXT_PUBLIC_SANITY_PROJECT_ID=cuy78njh
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_GA_ID=G-9955Q5FRRX           # Google Analytics 4
```

### To be added (when ready)
```
NEXT_PUBLIC_FB_PIXEL_ID=                 # Facebook Pixel (after ads setup)
```

## Team (O nás page)

Data live in `TYM` in `src/lib/tym.ts` (moved out of the page 2026-09-24).
The role label comes from the `zakladatel` flag ("Spoluzakladatel" vs
"Lektor"), so a new lecturer who did not found Weeks is one row with
`zakladatel: false`. **Don't bring back "jednatelé a zároveň lektoři" /
"celý týden jsme s dětmi"** (removed 2026-09-28 on Kryštof's feedback): with
more turnusy and hired lecturers it won't hold. A fuller "core tým" section
(photos, who owns B2B etc.) is planned but waits for the team's input.
`foto`, `email` and `telefon` are optional — without a photo the card shows the
field icon, without a contact it shows none. This repo is public: only put in
a contact the person wants public.
Each founder has `naStarosti` (what they answer for, shown on the card so a
parent or company knows whom to write) — all three work on everything,
summer camps above all, but:
1. **Kryštof Ježdík** - letní tábory; organizace táborů (tent icon)
2. **Lukáš Kubík** - online učebna a web; vývoj · UX · design (code icon)
3. **Štěpán Jurenka** - spolupráce s firmami (B2B); 3D modelování, tisk, IoT (box icon)

Bios, the "Jak Weeks vzniklo" story (SSPŠ → VŠE, lecturing) and LinkedIn links
were supplied by Lukáš on 2026-09-28. Photos come later — add `foto` in
`tym.ts`, nothing else changes.

**Instructor ratio is no longer promised** (2026-09-24): "1:5" depended on how
many children sign up and how many lecturers a term gets, so the site says
"malé skupinky" instead. Don't bring a fixed ratio back without the founder
confirming it. **Neither is a capacity cap** (2026-09-28): "nejvýše 15 dětí"
left the homepage, `/o-nas`, `/tabory`, the theme page and the FAQ — how many
children a turnus takes is decided with its venue and lecturers. Capacity shows
only on a term page, and only once the turnus is past `chystame`
(`turnusLabels().kapacita`); `site.test.ts` guards the FAQ.

## Contact Info

Phone: +420 703 046 440 (confirmed April 2026)
Source of truth: `SITE.phone` in `src/lib/site.ts`. `src/lib/locations.ts` reads it from there for the registration/e-mail flow — the number is written down once.

## DNS Configuration

Domain: weeks.cz (registered at subreg.cz)

```
A     @     76.76.21.21
CNAME www   cname.vercel-dns.com
TXT   @     google-site-verification=5epLUIbGFT0mcISr7rJZPFLcNlcAIFkQXe5cBY9nSdY
```

## Key Decisions Made (December 2024)

1. **Hero text**: "Přijímáme zájemce" (not "Registrace otevřena")
2. **Instructor ratio**: 1:5 (not 1:8) — superseded 2026-09-24, see "Team (O nás page)"
3. **Price**: 2 990 Kč (updated from 2 490)
4. **CTA wording**: "tábory" (not "běhy")
5. **No "Domů" in nav**: Logo serves as home link (standard UX)
6. **No map marker**: Would require paid Google Maps API
7. **Team icons**: Specialized Lucide icons instead of placeholder photos

## Key Decisions Made (March 2026)

_Historical record. Every decision below is about the product that no longer exists — weekend and one-day formats, `/program`, DDM registration links, the 2 990 Kč / 1 490 Kč prices. Kept to explain why things once looked the way they did; for what is live now see "Product: turnus-based summer camp" above._

1. **One-day camps**: 3D tisk + IoT as standalone one-day format, 1 490 Kč
2. **Visual balance**: Homepage presents all 3 camp formats equally (not MIX-dominant)
3. **Hero headline**: "IT tábory" (not "Víkendové IT kempy") — covers both formats
4. **Header CTA**: "Vybrat tábor" → `/program` (neutral, not MIX-only)
5. **CTA section**: 3 equal camp cards with gradient backgrounds + email signup
6. **One-day term status**: "Připravujeme" with dashed border + inline interest form
7. **Colors**: 3D tisk = primary/indigo, IoT = trust/emerald (consistent with program cards)
8. **One-day capacity**: Max 15 kids (same as MIX, changed from original 12)
9. **Analytics**: Separate events for one-day camps (interest_submit, view_oneday_camp)
10. **Alternating schedule**: One-day camps alternate So/Ne weekly (not Saturday-only)
11. **"Nezávazná registrace"**: Replaced "Mám zájem" — clearer non-binding intent + 14-day notice
12. **IoT includes Arduino**: Micro:bit + Arduino (not Micro:bit only)
13. **3D tisk content**: Removed "Prusa" brand from step titles, added printer models showcase
14. **3D tisk post-processing**: Removed "broušení a barvení", replaced with "Dokončení a výsledek"
15. **Summer MIX terms**: Multi-select checkbox form (not individual term cards)
16. **SummerBanner**: Prominent amber banner on homepage right after hero
17. **Confirmed one-day terms with DDM links**: Direct "Přihlásit se" buttons to DDM registration
18. **Visual equalization (March 16, 2026)**: MIX lost hero treatment — all 3 camps equal in ProgramSection, CTASection, and program page
19. **Program schedules updated from MIX.docx**: 8:30 arrival, 13:00 lunch + outdoor activity, 15:00 afternoon break, 16:30 departure
20. **One-day schedules derived from MIX**: 3D tisk = MIX Saturday minus VR/overnight prints; IoT = MIX Sunday minus overnight prints

## Key Decisions Made (April 2026)

_Historical record, same as the list above: the `/duben` ad landing page and the DDM registration flow it fed are both gone (`/kveten`, its successor, now redirects to `/tabory`)._

1. **Ad landing page `/duben`**: Minimal conversion page for IG ads — no Header/Footer, just logo + 2 camp cards + DDM CTAs
2. **Landing page URL**: `/duben` — short, reusable, memorable for IG bio/ads
3. **Pre-framing**: Text under CTA explaining DDM registration process (no mention of rodné číslo)
4. **Záchranná síť**: Lead capture email form per camp card with GDPR checkbox
5. **Osobní asistence**: Phone + WhatsApp section for parents stuck in DDM system
6. **GA4 virtual pageviews**: `/ad/duben` (page load), `/registrace-duben-{campId}` (CTA click), `/lead-duben-{campId}` (email submit)
7. **Landing page noindex**: `robots: 'noindex, nofollow'` — ad-only, not in Google

## Key Decisions Made (September 2026)

1. **Single product**: weekend/one-day formats and per-city pages replaced by one weekly příměstský tábor sold as turnusy (`/tabor`, `/tabor/[turnus]`) — see "Product: turnus-based summer camp" above
2. **Operator on the product**: `SITE.legalName` (Weeks s.r.o.) replaces DDM Praha 6 on the homepage, `/tabor` and structured data — `/o-nas`, `/kontakt`, `/gdpr`, `/podminky` and the registration backend followed within the same phase and now say Weeks s.r.o. too (see Project Overview)
3. **Age range**: 9–15 (was 10–15)
4. **Cities**: Praha and Karlovy Vary as a property of a turnus, not a branch of the site — old `/karlovy-vary/*` pages are gone
5. **Redirects**: old routes (`/program`, `/tabor-*`, `/kveten`, `/karlovy-vary*`) permanently redirect to the camp listing — retargeted from `/tabor` to `/tabory` in phase 6 (see `next.config.js`)
6. **Price/date source of truth**: `src/lib/turnusy.ts` only — see the warning above `TURNUSY` and the guard test in `src/lib/turnusy.test.ts`; the theme's source of truth is `src/lib/tabory.ts` (phase 6)
7. **Camp above turnus (phase 6)**: a theme is its own entity, a turnus points at it through `taborIds` (a list, so a future two-group week needs no migration of `term_id`); the description lives on the theme and only there
8. **Colour carries a role (phase 6)**: amber = action/state, cyan = technology, emerald = a parent's peace of mind, indigo = brand base — see "Design System" above
7. **Share image**: `src/app/opengraph-image.tsx` generates the OG/Twitter preview with `next/og`. The old static `public/og-image-v2.jpg` was deleted — it was publicly reachable at `weeks.cz/og-image-v2.jpg` and still rendered the dead offer („Praha · 10–15 let · Víkendové i jednodenní formáty“, „pořádá DDM Praha 6 ve spolupráci s HWLab“)

## Notes for Future Sessions

- Web is fully functional and deployed at weeks.cz (staging branch merged to main)
- Waitlist is actively collecting signups to admin@weeks.cz
- Google Search Console is set up and indexing
- Social media accounts (FB + IG) are created

### Current term status
Karlovy Vary summer 2027 is on sale since 2026-10-10: `kv-2027-cervenec`
and `kv-2027-srpen` (`src/lib/turnusy.ts`), FabLab VARY&TE, 5 990 Kč.
Praha game dev (`praha-2027-herni-vyvoj`, 12.–16. 7. 2027, ZŠ Břečťanová,
5 990 Kč) is on sale since 2026-11-10 — `prihlasky` for Praha in
`weeks-iot/src/lib/camp-offer.ts` was flipped with it. Since 2026-11-20
Praha also sells `praha-2027-3d-tisk` (19.–23. 7., ZŠ Chvaletická) and
`praha-2027-umela-inteligence` (26.–30. 7., ZŠ Břečťanová), since 2026-11-24 also
`praha-2027-webove-technologie` (26.–30. 7., ZŠ Břečťanová, second classroom); the Praha
`nabidka` in weeks-iot names all three camps by their short names.

The old weekend/one-day formats (MIX, one-day 3D tisk/IoT camps) and their
DDM Praha 6 registration links are gone, along with `/program`,
`/tabor-3d-tisk`, `/tabor-iot`, `/tabor-chytrych-technologii` and — since
phase 6 — the one-page `/tabor` itself. See "Redirects" above.

### When another turnus is confirmed (e.g. Praha)
- Fill in `start`, `end`, `priceKc`, `venueId` and `minimum` on the turnus in
  `src/lib/turnusy.ts` and flip `status` to `otevreno`. A turnus id is
  written into `registrations.term_id` — never change it once sold.
- `isBookable()` then switches the turnus card from the interest form to a
  real "Přihlásit dítě" registration CTA — no DDM link, no manual step.
- Nothing about the theme changes: `tabory.ts` does not carry dates or prices.
- Flip `prihlasky` for that city in `weeks-iot/src/lib/camp-offer.ts` — the
  učebna's lobby, course finale and parent account show the camp card from
  it, and nothing checks that the two repos agree. The same applies the other way:
  closing a turnus here means flipping it back there.

### Ad landing pages
None exist right now. `/kveten` (May 2026, 3D tisk/IoT one-day terms)
permanently redirects to `/tabory` (`next.config.js` `redirects()`). Its
predecessor `/duben` (April 2026 campaign) was removed before this phase and
has no redirect configured — the route no longer exists and 404s.

### Other pending items
- Facebook Pixel — when ready for advertising
- Consider listing on detske-tabory.info (free) and cesketabory.cz for visibility

## Repo & team workflow

- **Org**: `weeks-cz` on GitHub (free, owned by Lukáš). Owners: Lukáš (lukoluko8), Štěpán (step4n), Kryštof (jezdikk), admin@weeks.cz.
- **Sister repos**: `weeks-cz/weeks-hub` (app.weeks.cz), `weeks-cz/weeks-iot` (ucebna.weeks.cz — since 2026-09-29 production; iot.weeks.cz 308-redirects there — + klicenka.weeks.cz). All public, code-only.
- **Strategic docs**: live in private repo `weeks-cz/weeks-internal` under `web/docs/`. ROADMAP, content spec, UI/UX spec, plans, specs all moved there 2026-05-09. **Do not commit business strategy or competitive context here** — this repo is public.
- **Deploys**: Vercel auto-deploys `main` branch to weeks.cz on push.
- **Vercel Hobby author block**: Free tier rejects deployments when commit author is not Lukáš (lukoluko8@gmail.com). Commits by step4n or jezdikk hit error: *"Git author X must have access to the project on Vercel"*.
  - **Workaround until Vercel Pro upgrade ($20/mo, deferred until s.r.o.)**: Lukáš (or Claude) squashes Š/K feature branches into a single Lukáš-authored commit on main:
    ```bash
    cd <fresh-clone>
    git checkout main && git pull
    git read-tree -u --reset <feature-branch>
    git -c user.email=lukoluko8@gmail.com commit \
      --author="Lukáš Kubík <lukoluko8@gmail.com>" \
      -m "feat(...): squashed <feature-branch>"
    git push origin main
    ```
  - This pattern was used 6× during 2026-05 batch deploy. Š/K push to feature branches normally; ask Lukáš (or open issue) when ready to deploy.
