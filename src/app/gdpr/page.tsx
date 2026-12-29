import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Ikona } from '@/components/w2/Ikona'
import { Mrizka } from '@/components/w2/Mrizka'
import { PravniObsah, type PolozkaObsahu } from '@/components/w2/PravniObsah'
import { BreadcrumbSchema } from '@/components/seo/StructuredData'
import { PRAVNI_ZNENI, SITE } from '@/lib/site'
import { sazba } from '@/components/w2/text'
import { PLATNOST_DNI, rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'

const pageTitle = 'Ochrana osobních údajů (GDPR)'
const pageDescription = 'Zásady ochrany osobních údajů pro IT tábory Weeks. Informace o zpracování osobních údajů v souladu s GDPR.'
const pageUrl = 'https://weeks.cz/gdpr'

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: pageUrl,
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    type: 'website',
    locale: 'cs_CZ',
    siteName: 'Weeks',
    // Next slučuje `openGraph` z metadat jen mělce — vlastní blok tu proto musí
    // nést i obrázek, jinak přebije kořenový a náhled při sdílení zmizí.
    images: [
      {
        url: `${SITE.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: pageTitle,
      },
    ],
  },
  // Twitter dědí ze stejného důvodu jako `openGraph` — vlastní blok na téhle
  // úrovni jen mělce přebíjí kořenový, takže bez obrázku se stránka sdílí
  // bez náhledu.
  twitter: {
    card: 'summary',
    title: pageTitle,
    description: pageDescription,
    images: [`${SITE.url}/opengraph-image`],
  },
  robots: {
    index: true,
    follow: true,
  },
}

/*
  Jedno znění zásad pro celý web.

  Do téhle fáze stránka nesla dvě paralelní sady oddílů: horní (správce DDM
  Praha 6, „sbíráme pouze e-mailovou adresu") a dolní, přenesenou z bývalé
  /karlovy-vary/gdpr (správce Lukáš Kubík, osm kategorií údajů). Sady si
  odporovaly ve správci, rozsahu údajů, právním základu i době uchování.
  Zůstalo jedno znění: identifikace pořadatele ze `SITE`, rozsah údajů podle
  toho, co formuláře skutečně sbírají (`src/lib/registration.ts`), a u každého
  tématu ta z obou formulací, která popisuje skutečný provoz webu (registrace
  v Supabase, platba přes Comgate).

  POZOR — jedna výjimka: oddíl 2. Vypsat rozsah údajů podle `registration.ts`
  bylo zadané, ale **účely, které jsou u jednotlivých údajů uvedené, jsou nově
  formulované** (identifikace smluvní strany, daňový doklad, ošetření dítěte,
  přizpůsobení zadání, celý blok vyzvedávání, popis souhlasů, poznámka
  k objednávce, vyřízení dotazu z kontaktního formuláře — a devátý: původní
  „Stravovací omezení a alergie – pro zajištění bezpečnosti dítěte" a „Zdravotní
  omezení – pouze pokud jsou relevantní pro bezpečnou účast" jsou sloučené do
  jedné položky s účelem „bezpečnost **a stravování**"; u zvláštní kategorie
  údajů váží rozšíření účelu víc než u jména nebo adresy). Účel zpracování je
  podle čl. 13 odst. 1 písm. c) GDPR údaj, kterým se správce váže — tyhle věty
  tedy nejsou přepis, ale nový závazek a čekají na kontrolu (otázka č. 11
  v reportu úkolu 8). Mimo oddíl 2 pocházejí všechny věty z předchozího znění
  téhle stránky.

  Text čeká na kontrolu týmu.

  Rozepsaná přihláška (2026-12-29): doplněk je jen návrh a ukáže se teprve se
  zapnutým přepínačem ROZEPSANA_PRIHLASKA. Právní základ v něm schválně není,
  je to otevřená otázka pro právníka. Doplnit před zapnutím do oddílu 4 a
  zároveň posunout `PRAVNI_ZNENI.gdpr`.
*/

/** Obsah stránky – musí odpovídat oddílům níž (`id` = kotva `<section>`). */
const OBSAH: PolozkaObsahu[] = [
  { id: 'cl-1', nazev: '1. Správce osobních údajů' },
  { id: 'cl-2', nazev: '2. Jaké osobní údaje zpracováváme' },
  { id: 'cl-3', nazev: '3. Účel zpracování osobních údajů' },
  { id: 'cl-4', nazev: '4. Právní základ zpracování' },
  { id: 'cl-5', nazev: '5. Doba uchovávání údajů' },
  { id: 'cl-6', nazev: '6. Vaše práva' },
  { id: 'cl-7', nazev: '7. Jak uplatnit Vaše práva' },
  { id: 'cl-8', nazev: '8. Předávání údajů třetím stranám' },
  { id: 'cl-9', nazev: '9. Zabezpečení osobních údajů' },
  { id: 'cl-10', nazev: '10. Cookies a sledovací technologie' },
  { id: 'cl-11', nazev: '11. Přibližná poloha podle IP adresy' },
  { id: 'cl-12', nazev: '12. Právo podat stížnost' },
  { id: 'cl-13', nazev: '13. Změny zásad ochrany osobních údajů' },
  { id: 'cl-14', nazev: '14. Kontakt' },
]

export default function GDPRPage() {
  const breadcrumbItems = [
    { name: 'Domů', url: 'https://weeks.cz' },
    { name: 'Ochrana osobních údajů', url: 'https://weeks.cz/gdpr' },
  ]

  const rozepsana = rozepsanaZapnuta()

  return (
    <>
      <BreadcrumbSchema items={breadcrumbItems} />
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi zahlavi-kratke dark mrizka">
          <Mrizka />
          <div className="wrap">
            <div className="zahlavi-uzke">
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <span>Ochrana osobních údajů</span>
              </nav>
              <h1>Ochrana osobních údajů</h1>
              <p className="zahlavi-perex">Zásady zpracování osobních údajů v souladu s nařízením GDPR</p>
              <div className="cipy-info">
                <span className="cip-info">
                  <Ikona id="kalendar" />
                  Účinnost od: {sazba(PRAVNI_ZNENI.gdpr.ucinnost)}
                </span>
                <a className="cip-info" href="#cl-6">
                  <Ikona id="stit" />
                  Vaše práva
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="sec sec-papir bez-linky">
          <div className="wrap pravni-rozvrh">
            <PravniObsah polozky={OBSAH} />

            <article className="pravni">
            <section id="cl-1">
              <h2>1. Správce osobních údajů</h2>
              <p>
                Správcem Vašich osobních údajů je:
              </p>
              <div className="ramec">
                <p className="tucne">{SITE.legalName}</p>
                <p>IČO: {SITE.ico}</p>
                <p>Sídlo: {SITE.address}</p>
                <p>Zapsaná v obchodním rejstříku vedeném u {SITE.court}</p>
                <p>E-mail: {SITE.email}</p>
                <p>Telefon: {SITE.phone}</p>
                <p>Web: weeks.cz</p>
                <p className="small muted">
                  {SITE.legalName} je pořadatelem táborů Weeks a správcem osobních údajů účastníků.
                </p>
              </div>
            </section>

            <section id="cl-2">
              <h2>2. Jaké osobní údaje zpracováváme</h2>
              <p>
                Rozsah údajů závisí na tom, který formulář na webu vyplníte.
              </p>

              <div>
                <div className="ramec">
                  <p className="tucne">Závazná přihláška dítěte na tábor</p>
                  <p className="muted">Údaje o zákonném zástupci:</p>
                  <ul>
                    <li><strong>Jméno a příjmení</strong> – pro identifikaci smluvní strany</li>
                    <li><strong>E-mailová adresa</strong> – pro komunikaci a potvrzení registrace</li>
                    <li><strong>Telefonní číslo</strong> – pro urgentní kontakt v průběhu tábora</li>
                    <li><strong>Fakturační adresa</strong> – pro vystavení faktury</li>
                  </ul>
                  <p className="muted">Údaje o dítěti:</p>
                  <ul>
                    <li><strong>Jméno a příjmení</strong> – pro identifikaci účastníka</li>
                    <li><strong>Datum narození</strong> – pro zařazení do vhodné skupiny</li>
                    <li><strong>Zdravotní pojišťovna</strong> – pro případ ošetření dítěte; při nástupu se dokládá kopií průkazu (viz <Link href="/podminky">podmínky</Link>, čl. 27)</li>
                    <li><strong>Zdravotní omezení a alergie</strong> (nepovinné) – pro zajištění bezpečnosti a stravování dítěte</li>
                    <li><strong>Dosavadní zkušenosti</strong> (nepovinné) – pro přizpůsobení zadání</li>
                  </ul>
                  <p className="muted">Údaje o vyzvedávání:</p>
                  <ul>
                    <li><strong>Způsob vyzvednutí</strong> (dítě odchází samo / s uvedenou osobou)</li>
                    <li><strong>Čas odchodu</strong> (nepovinné)</li>
                    <li><strong>Osoby oprávněné dítě vyzvednout</strong> (nepovinné) – abychom dítě nepředali nikomu jinému</li>
                  </ul>
                  <p className="muted">Souhlasy a doklad o jejich udělení:</p>
                  <ul>
                    <li><strong>Souhlas s obchodními podmínkami</strong> a <strong>souhlas se zpracováním osobních údajů</strong> (oba povinné)</li>
                    <li><strong>Souhlas s pořizováním fotografií</strong> a <strong>souhlas se zasíláním novinek</strong> (oba nepovinné)</li>
                    <li><strong>IP adresa při odeslání registrace</strong> – uchováváme jako doklad o udělení souhlasu s obchodními podmínkami (oprávněný zájem, čl. 6 odst. 1 písm. f) GDPR)</li>
                  </ul>
                  <p className="muted">
                    Dále zpracováváme <strong>poznámku k objednávce</strong> (nepovinné), pokud ji v posledním
                    kroku přihlášky vyplníte.
                  </p>
                </div>

                {rozepsana && (
                  <div className="ramec" id="rozepsana-prihlaska">
                    <p className="tucne">Rozepsaná přihláška</p>
                    <p>
                      Když v prvním kroku přihlášky kliknete na „Další“, uložíme{' '}
                      <strong>jméno a příjmení, e‑mail a telefon</strong> zákonného zástupce, vybraný termín, volbu „jako dárek“ a případný souhlas s novinkami.
                      Fakturační adresa, údaje o dítěti ani o vyzvedávání se do odeslání celé přihlášky neukládají.
                    </p>
                    <ul>
                      <li>
                        <strong>Účel</strong> – abyste přihlášku mohli dokončit později. Když ji
                        nedokončíte, pošleme vám e‑mail s odkazem a nejvýše jedno připomenutí. Novinky
                        o táborech posíláme jen se samostatným souhlasem.
                      </li>
                      <li>
                        <strong>Doba uložení</strong> – {PLATNOST_DNI}&nbsp;dní od posledního uložení, potom
                        záznam automaticky smažeme. Odesláním přihlášky se smaže hned.
                      </li>
                      <li>
                        <strong>Smazání</strong> – kdykoli odkazem v e‑mailu nebo na {SITE.email}.
                      </li>
                      <li>
                        <strong>Ochrana před opakovanými e‑maily</strong> – po odeslání e‑mailu si{' '}
                        {PLATNOST_DNI}&nbsp;dní necháváme jen kód odvozený z e‑mailové adresy (ne adresu
                        samotnou), abychom na ni neposílali další zprávy. Zůstává i po smazání rozepsané
                        přihlášky.
                      </li>
                    </ul>
                    <p className="muted">Rozepsaná přihláška není závazná a nedrží místo na táboře.</p>
                  </div>
                )}

                <div className="ramec">
                  <p className="tucne">Formuláře zájmu a odběr novinek</p>
                  <ul>
                    <li><strong>Jméno a e-mailová adresa</strong> – při zanechání kontaktu na chystaný turnus</li>
                    <li><strong>E-mailová adresa</strong> – při přihlášení k odběru novinek na úvodní stránce</li>
                  </ul>
                  <p className="muted">
                    Zadáte-li pouze kontakt do těchto formulářů, žádné další osobní údaje o Vás
                    ani o dítěti nezpracováváme.
                  </p>
                </div>

                <div className="ramec">
                  <p className="tucne">Kontaktní formulář</p>
                  <ul>
                    <li><strong>Jméno, e-mailová adresa a text zprávy</strong> – pro vyřízení Vašeho dotazu</li>
                    <li><strong>Název firmy</strong> (povinný) a <strong>telefonní číslo</strong> (nepovinné) – pro vyřízení poptávky od firmy</li>
                    <li><strong>Údaj o udělení souhlasu</strong> se zpracováním osobních údajů – abychom doložili, že jste souhlas udělili</li>
                  </ul>
                  <p className="muted">
                    Název firmy a telefonní číslo zadáváte pouze v poptávkovém formuláři na
                    stránce <Link href="/firmy">Pro firmy</Link>; běžný
                    kontaktní formulář je nevyžaduje.
                  </p>
                </div>
              </div>

              <div className="ramec ramec-info">
                <p className="tucne">Zdravotní omezení a alergie</p>
                <p>
                  Zdravotní omezení a alergie dítěte jsou zvláštní kategorií osobních údajů.
                  Jejich uvedení je dobrovolné a zpracováváme je na základě Vašeho výslovného
                  souhlasu — podrobnosti v článku 4 níže.
                </p>
              </div>
            </section>

            <section id="cl-3">
              <h2>3. Účel zpracování osobních údajů</h2>
              <div>
                <div className="ramec">
                  <p className="tucne">Registrace a organizace tábora</p>
                  <ul>
                    <li>Zpracování a potvrzení přihlášky</li>
                    <li>Komunikace s rodiči před táborem, v jeho průběhu a po něm</li>
                    <li>Zajištění stravování a bezpečnosti dítěte</li>
                    <li>Fakturace a vedení účetních dokladů</li>
                  </ul>
                </div>
                <div className="ramec">
                  <p className="tucne">Informování o novinkách (pouze se souhlasem)</p>
                  <ul>
                    <li>Zasílání informací o nových termínech a volných místech</li>
                    <li>Upozornění na spuštění registrace</li>
                    <li>Informace o změnách v programu nebo podmínkách</li>
                    <li>Marketingová komunikace týkající se aktivit Weeks</li>
                  </ul>
                </div>
              </div>
            </section>

            <section id="cl-4">
              <h2>4. Právní základ zpracování</h2>
              <div>
                <div className="ramec">
                  <p className="tucne">
                    Plnění smlouvy (čl. 6 odst. 1 písm. b) GDPR)
                  </p>
                  <p>
                    Zpracování registračních údajů je nezbytné pro splnění smlouvy (přihláška na tábor),
                    jejíž stranou je subjekt údajů (zákonný zástupce dítěte).
                  </p>
                </div>
                <div className="ramec">
                  <p className="tucne">
                    Souhlas subjektu údajů (čl. 6 odst. 1 písm. a) GDPR)
                  </p>
                  <p>
                    Zpracování jména a e-mailové adresy pro zasílání novinek a marketingové
                    komunikace je podmíněno Vaším dobrovolným souhlasem. Souhlas můžete
                    kdykoli odvolat.
                  </p>
                </div>
                <div className="ramec">
                  <p className="tucne">
                    Splnění právní povinnosti (čl. 6 odst. 1 písm. c) GDPR)
                  </p>
                  <p>
                    Vedení účetních dokladů v souladu s účetními a daňovými předpisy ČR.
                  </p>
                </div>
                <div className="ramec">
                  <p className="tucne">
                    Výslovný souhlas se zvláštní kategorií údajů (čl. 9 odst. 2 písm. a) GDPR)
                  </p>
                  <p>
                    Pokud v registraci uvedete zdravotní omezení nebo alergie dítěte (zvláštní
                    kategorie osobních údajů), zpracováváme je na základě Vašeho výslovného souhlasu
                    výhradně za účelem zajištění bezpečné účasti dítěte na táboře. Uvedení těchto
                    údajů je dobrovolné.
                  </p>
                </div>
                <div className="ramec">
                  <p className="tucne">
                    Oprávněný zájem (čl. 6 odst. 1 písm. f) GDPR)
                  </p>
                  <p>
                    IP adresu v okamžiku odeslání přihlášky uchováváme jako doklad o udělení
                    souhlasu s obchodními podmínkami.
                  </p>
                </div>
              </div>
            </section>

            <section id="cl-5">
              <h2>5. Doba uchovávání údajů</h2>
              <ul>
                <li><strong>Registrační údaje</strong> – po dobu trvání tábora a 1 rok po jeho skončení (pro případné reklamace)</li>
                {rozepsana && (
                  <li><strong>Rozepsaná přihláška</strong> – {PLATNOST_DNI}&nbsp;dní od posledního uložení, včetně souhlasu s novinkami, který jste v ní udělili</li>
                )}
                <li><strong>Účetní doklady</strong> – 5&nbsp;let od konce zdaňovacího období (zákonná povinnost)</li>
                <li><strong>E-mailová adresa pro novinky</strong> – do odvolání souhlasu, maximálně 3 roky od poslední interakce</li>
              </ul>
              <p>
                Po uplynutí uvedených dob — nebo kdykoli na základě Vaší žádosti — údaje z evidence
                odstraníme nebo anonymizujeme. O výmaz svých údajů (mimo zákonem povinné účetní
                doklady) můžete kdykoli požádat na {SITE.email}.
              </p>
            </section>

            <section id="cl-6">
              <h2>6. Vaše práva</h2>
              <p>
                V souvislosti se zpracováním Vašich osobních údajů máte následující práva:
              </p>
              <div>
                <div className="ramec">
                  <h3>Právo na přístup</h3>
                  <p>
                    Máte právo získat informaci o tom, jaké údaje o Vás zpracováváme.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo na opravu</h3>
                  <p>
                    Máte právo na opravu nepřesných nebo neúplných osobních údajů.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo na výmaz</h3>
                  <p>
                    Máte právo požadovat vymazání Vašich osobních údajů (právo „být zapomenut"),
                    pokud odpadl právní základ pro jejich zpracování.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo na omezení zpracování</h3>
                  <p>
                    Máte právo požadovat omezení zpracování svých osobních údajů.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo na přenositelnost</h3>
                  <p>
                    Máte právo získat kopii Vašich údajů ve strukturovaném, běžně používaném formátu.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo vznést námitku</h3>
                  <p>
                    Máte právo vznést námitku proti zpracování Vašich osobních údajů, zejména
                    pro účely přímého marketingu.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Právo odvolat souhlas</h3>
                  <p>
                    Máte právo kdykoli odvolat souhlas se zpracováním údajů, aniž by to mělo vliv na
                    zákonnost zpracování založeného na souhlasu uděleném před jeho odvoláním.
                  </p>
                </div>
              </div>
            </section>

            <section id="cl-7">
              <h2>7. Jak uplatnit Vaše práva</h2>
              <p>
                Pro uplatnění Vašich práv nás můžete kontaktovat:
              </p>
              <div className="ramec">
                <ul>
                  <li><strong>E-mail:</strong> {SITE.email}</li>
                  <li><strong>Odhlášení z odběru:</strong> Pomocí odkazu v patičce každého e-mailu</li>
                </ul>
              </div>
              <p>
                Na Vaši žádost odpovíme bez zbytečného odkladu, nejpozději do jednoho měsíce od
                obdržení žádosti. Tuto lhůtu můžeme v odůvodněných případech prodloužit o další dva měsíce.
              </p>
            </section>

            <section id="cl-8">
              <h2>8. Předávání údajů třetím stranám</h2>
              <p>
                Vaše osobní údaje jsou zpracovávány za pomoci následujících zpracovatelů:
              </p>
              <ul>
                <li><strong>Supabase</strong> – cloudová databáze pro uložení registračních dat (servery v EU)</li>
                <li><strong>Formspree</strong> – zpracování kontaktních a zájmových formulářů</li>
                <li><strong>Resend</strong> – odesílání transakčních e-mailů (potvrzení registrace, nástupní list{rozepsana && ', odkaz na dokončení rozepsané přihlášky'})</li>
                <li><strong>Fakturoid</strong> – vystavení a evidence daňových dokladů (faktur)</li>
                <li><strong>Comgate a.s.</strong> – provozovatel platební brány (zpracování platby), IČ 27924505</li>
                <li><strong>Vercel</strong> – hosting a technický provoz webu</li>
                <li><strong>Upstash</strong> – dočasné uložení IP adresy pro ochranu formulářů před zneužitím (odesílání zpráv, registrace, platba){rozepsana && '. U rozepsané přihlášky také kód odvozený z e-mailové adresy, na jeden den'}</li>
                <li><strong>Sentry</strong> – monitoring chyb serverové části aplikace (pomáhá nám rychle odhalit a opravit závady)</li>
                <li><strong>Sanity</strong> – správa obsahu webu</li>
                <li><strong>Google (Google Analytics)</strong> – měření návštěvnosti, pouze s Vaším souhlasem</li>
                <li><strong>Meta Platforms (Facebook Pixel)</strong> – měření účinnosti reklam, pouze s Vaším souhlasem</li>
                <li><strong>Seznam.cz (Sklik)</strong> – měření účinnosti reklam, pouze s Vaším souhlasem</li>
              </ul>
              <p>
                Všichni zpracovatelé jsou pečlivě vybráni a zavázáni k ochraně osobních údajů v souladu
                s GDPR. Vaše údaje neprodáváme třetím stranám pro jejich marketingové účely.
              </p>
            </section>

            <section id="cl-9">
              <h2>9. Zabezpečení osobních údajů</h2>
              <p>
                Přijali jsme vhodná technická a organizační opatření k ochraně Vašich osobních údajů
                před náhodným nebo neoprávněným zničením, ztrátou, změnou, neoprávněným zpřístupněním
                nebo jakýmkoliv jiným neoprávněným zpracováním.
              </p>
              <ul>
                <li>Šifrované připojení (HTTPS)</li>
                <li>Data v databázi chráněna pomocí Row Level Security (Supabase)</li>
                <li>Přístup k údajům pouze pro oprávněné osoby</li>
                <li>Pravidelné bezpečnostní aktualizace</li>
                <li>Pravidelné zálohy dat</li>
              </ul>
            </section>

            <section id="cl-10">
              <h2>10. Cookies a sledovací technologie</h2>
              <p>
                Náš web může používat následující typy cookies:
              </p>
              <div>
                <div className="ramec">
                  <h3>Nezbytné cookies</h3>
                  <p>
                    Technické cookies nutné pro správné fungování webu. Tyto cookies nevyžadují souhlas.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Analytické cookies</h3>
                  <p>
                    Slouží k měření návštěvnosti a analýze chování uživatelů na webu (Google Analytics).
                    Používáme je pouze s Vaším souhlasem.
                  </p>
                </div>
                <div className="ramec">
                  <h3>Marketingové cookies</h3>
                  <p>
                    Slouží k měření účinnosti reklam a cílení (Facebook Pixel / Meta, Sklik / Seznam.cz).
                    Aktivujeme je pouze s Vaším souhlasem.
                  </p>
                </div>
              </div>
              <p>
                Svůj souhlas s cookies můžete kdykoli změnit nebo odvolat odkazem
                <strong> „Nastavení cookies"</strong> v patičce webu — stejně snadno, jako jste jej udělili.
              </p>
            </section>

            <section id="cl-11">
              <h2>11. Přibližná poloha podle IP adresy</h2>
              <p>
                Pro zobrazení nabídky táborů z nejbližšího místa odvozujeme z Vaší IP adresy
                přibližný region (kraj). Tuto informaci <strong>neukládáme</strong> — slouží pouze
                k jednorázovému zobrazení upozornění na tábory ve Vašem kraji. Právním základem je
                náš oprávněný zájem nabídnout relevantní obsah; zpracování je minimální a nevede
                k identifikaci konkrétní osoby.
              </p>
            </section>

            <section id="cl-12">
              <h2>12. Právo podat stížnost</h2>
              <p>
                Pokud se domníváte, že zpracováváme Vaše osobní údaje v rozporu s právními předpisy,
                máte právo podat stížnost u dozorového úřadu:
              </p>
              <div className="ramec">
                <p className="tucne">
                  Úřad pro ochranu osobních údajů
                </p>
                <p>Pplk. Sochora 27</p>
                <p>170 00 Praha 7</p>
                <p>Web: www.uoou.cz</p>
                <p>E-mail: posta@uoou.cz</p>
              </div>
            </section>

            <section id="cl-13">
              <h2>13. Změny zásad ochrany osobních údajů</h2>
              <p>
                Tyto zásady můžeme čas od času aktualizovat. O podstatných změnách Vás budeme
                informovat e-mailem nebo prostřednictvím oznámení na našem webu.
              </p>
              <p>
                Doporučujeme Vám tyto zásady pravidelně kontrolovat, abyste byli informováni
                o tom, jak chráníme Vaše osobní údaje.
              </p>
            </section>

            <section id="cl-14">
              <h2>14. Kontakt</h2>
              <p>
                V případě jakýchkoliv dotazů ohledně těchto zásad nebo zpracování Vašich osobních
                údajů nás neváhejte kontaktovat:
              </p>
              <div className="ramec ramec-kontakt">
                <p className="tucne">{SITE.legalName}</p>
                <p>IČO: {SITE.ico}</p>
                <p>Sídlo: {SITE.address}</p>
                <p>E-mail: {SITE.email}</p>
                <p>Telefon: {SITE.phone}</p>
                <p>
                  Místo konání tábora je uvedené u konkrétního turnusu na weeks.cz.
                </p>
              </div>
            </section>

            <div className="pravni-paticka">
              <p className="small muted">
                Tyto zásady ochrany osobních údajů jsou platné a účinné od{' '}
                {sazba(PRAVNI_ZNENI.gdpr.ucinnost)}.
              </p>
              <p className="small muted">
                Poslední aktualizace: {sazba(PRAVNI_ZNENI.gdpr.aktualizace)}
              </p>
            </div>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
