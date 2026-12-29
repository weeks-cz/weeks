import { NavodStranka, Obrazek, navodMetadata, type Oddil } from '@/components/navody/NavodStranka'
import { Kod, P, Seznam, Tabulka } from '@/components/navody/Text'
import { LEKCE, doUcebny } from '@/lib/navody'
import { DVE_HRANICE, ZAKLAD } from './kod'

const SLUG = 'nocni-svetlo-arduino'
export const metadata = navodMetadata(SLUG)

const WOKWI = 'https://docs.wokwi.com/parts/wokwi-photoresistor-sensor'
const RVP = 'https://prohlednout.rvp.cz/zakladni-vzdelavani/vzdelavaci-oblasti/inf'
const lekce = doUcebny(LEKCE.nocniSvetlo, SLUG)

const oddily: Oddil[] = [
  {
    id: 'co-postavis',
    nazev: 'Co postavíš',
    obsah: (
      <>
        <P>
          Senzor měří, kolik je kolem něj světla. Arduino to číslo čte pětkrát za vteřinu a porovnává s hranicí, kterou
          nastavíš. Když je tma, rozsvítí LED. Když je světlo, zhasne ji.
        </P>
        <P>
          {`Součástky ještě nemáš? Celý projekt jde postavit i [v prohlížeči v naší učebně](${lekce}). Místo zakrývání senzoru rukou tam posouváš jezdec „Světlo v místnosti“. V učebně je to poslední, sedmá lekce a počítá se na ni 30 minut. Jestli s Arduinem teprve začínáš, projdi nejdřív [lekci s první LED](${doUcebny(LEKCE.prvni, SLUG)}). Co koupit, radí [návod pro rodiče](/navody/arduino-pro-deti#co-koupit).`}
        </P>
      </>
    ),
  },
  {
    id: 'co-potrebujes',
    nazev: 'Co potřebuješ',
    obsah: (
      <Seznam
        polozky={[
          'Arduino Uno a USB kabel',
          'nepájivé pole (breadboard)',
          'modul s fotorezistorem, který má piny VCC, GND, DO a AO',
          'červenou LED',
          'rezistor 220 Ω',
          'propojovací vodiče',
        ]}
      />
    ),
  },
  {
    id: 'zapojeni',
    nazev: 'Zapojení',
    obsah: (
      <>
        <P>Zapojuj s odpojeným USB kabelem. Spojení je šest:</P>
        <Tabulka
          hlavicka={['Odkud', 'Kam', 'K čemu to je']}
          radky={[
            ['modul VCC', 'Arduino 5V', 'napájení senzoru'],
            ['modul GND', 'Arduino GND', 'zem senzoru'],
            ['modul AO', 'Arduino A0', 'tudy chodí naměřené číslo'],
            ['Arduino pin 9', 'rezistor 220 Ω', 'signál pro LED'],
            ['druhý konec rezistoru', 'delší nožička LED', 'rezistor hlídá proud'],
            ['kratší nožička LED', 'Arduino GND', 'cesta zpátky na zem'],
          ]}
        />
        <P>
          Pin DO na modulu nech volný. Umí říct jen ano, nebo ne, a my chceme celé číslo.
        </P>
        <Obrazek
          src="/images/navody/nocni-svetlo-svetlo.webp"
          alt="Schéma z učebny: modul s fotorezistorem vede na 5V, GND a A0, LED přes rezistor na pin 9. LED nesvítí."
          sirka={860}
          vyska={655}
          popisek="Stejné zapojení v učebně, když je v místnosti světlo: LED nesvítí. Snímek ze simulátoru v učebně Weeks."
        />
        <h3>Máš jen samotný fotorezistor se dvěma nožičkami?</h3>
        <P>
          Potřebuješ k němu ještě rezistor 10 kΩ. Jednu nožičku fotorezistoru dej na 5V, druhou na A0. Ze stejného místa
          na A0 veď rezistor 10 kΩ na GND. LED zůstává stejná.
        </P>
      </>
    ),
  },
  {
    id: 'program',
    nazev: 'Program',
    obsah: (
      <>
        <P>Tenhle program nahraj do Arduina, nebo ho vlož do učebny v režimu „Kód“:</P>
        <Kod popis="Program nočního světla">{ZAKLAD}</Kod>
        <P>
          Svítí ti LED na stole ve dne a ve tmě zhasne? Nic jsi nepokazil ani nepokazila, jen tvůj senzor měří obráceně.
          Opravíš to v dalším kroku jedním znakem.
        </P>
        <Seznam
          polozky={[
            '`analogRead(senzor)` změří napětí na pinu A0 a vrátí číslo od 0 do 1023.',
            '`Serial.println(svetlo)` to číslo pošle do počítače. Uvidíš ho v sériovém monitoru.',
            '`if (svetlo < hranice)` se zeptá: je číslo menší než 400? Když ano, LED svítí. Jinak (`else`) zhasne.',
            '`delay(200)` počká 200 milisekund, ať čísla neletí moc rychle.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'smer',
    nazev: 'Nejdřív změř, co tvůj senzor posílá',
    obsah: (
      <>
        <P>
          Tohle je krok, na kterém se skutečné součástky liší od simulátoru. V naší učebně znamená malé číslo tmu. Některé
          moduly to ale mají **obráceně**: čím větší tma, tím větší číslo. Tak se chová třeba
          [modul popsaný v dokumentaci simulátoru Wokwi](https://docs.wokwi.com/parts/wokwi-photoresistor-sensor), kde
          hodnota ve tmě stoupá až k 1016 a na silném světle klesá pod 40.
        </P>
        <Seznam
          cislovany
          polozky={[
            'Nahraj program a otevři sériový monitor. Rychlost nastav na 9600.',
            'Nech senzor na světle a zapiš si číslo.',
            'Zakryj ho rukou a zapiš si druhé číslo.',
          ]}
        />
        <Tabulka
          hlavicka={['Co ti vyšlo', 'Co napsat do podmínky']}
          radky={[
            ['ve tmě je číslo **menší**', '`if (svetlo < hranice)`, tedy nech to, jak to je'],
            ['ve tmě je číslo **větší**', '`if (svetlo > hranice)`, tedy otoč znaménko'],
          ]}
        />
      </>
    ),
  },
  {
    id: 'hranice',
    nazev: 'Nastav hranici tmy',
    obsah: (
      <>
        <P>
          Číslo 400 je jen začátek. Správná hranice leží mezi tvými dvěma čísly, nejjednodušší je vzít střed. Kdyby ti na
          světle vyšlo 700 a pod rukou 200, nastav hranici na 450.
        </P>
        <P>
          Pak to zkus večer. Když se světlo rozsvěcí moc brzy, posuň hranici blíž k číslu pro tmu. Když moc pozdě, posuň
          ji blíž k číslu pro světlo.
        </P>
      </>
    ),
  },
  {
    id: 'nefunguje',
    nazev: 'Když to nefunguje',
    obsah: (
      <Tabulka
        hlavicka={['Co vidíš', 'Co zkontrolovat']}
        radky={[
          ['LED nesvítí nikdy', 'Není otočená? Delší nožička patří k rezistoru. Je rezistor opravdu na pinu 9?'],
          ['LED svítí pořád', 'Porovnej čísla v monitoru s hranicí. Možná má tvůj senzor opačný směr.'],
          ['Svítí ve dne a zhasíná v noci', 'Otoč znaménko v podmínce.'],
          ['Číslo se nemění, když senzor zakryješ', 'Vede drátek z AO, ne z DO? A končí na A0?'],
          ['V monitoru jsou nesmyslné znaky', 'Rychlost monitoru musí být 9600, stejná jako v programu.'],
          ['LED za šera poblikává', 'Číslo skáče kolem hranice. Pomůžou dvě hranice, viz další oddíl.'],
        ]}
      />
    ),
  },
  {
    id: 'vylepseni',
    nazev: 'Vylepšení: ať za šera nebliká',
    obsah: (
      <>
        <P>
          Když je světla přesně na hranici, číslo přeskakuje chvíli pod ni a chvíli nad ni. LED pak bliká. Řešení jsou dvě
          hranice: pod první se rozsvítí, nad druhou zhasne a mezi nimi zůstane tak, jak byla.
        </P>
        <Kod popis="Noční světlo se dvěma hranicemi">{DVE_HRANICE}</Kod>
        <P>
          Pokud tvůj senzor posílá ve tmě větší čísla, otoč obě znaménka a prohoď i hodnoty, aby `tma` byla větší než
          `den`.
        </P>
        <P>
          Další nápad: místo jedné LED zapoj tři na piny 9, 10 a 11, každou s vlastním rezistorem 220 Ω, a rozsviť je
          postupně podle toho, jak velká je tma.
        </P>
      </>
    ),
  },
  {
    id: 'pro-ucitele',
    nazev: 'Pro učitele',
    obsah: (
      <>
        <P>
          {`Projekt jde odučit i bez součástek, každému žákovi stačí počítač s prohlížečem. [Lekce v učebně](${lekce}) se otevře bez účtu a počítá s 30 minutami. Předpokládá ale, že žáci už znají výstup na LED a podmínku, tedy první až třetí lekci kurzu.`}
        </P>
        <P>
          {`Program se dá složit i z bloků. To odpovídá výstupu informatiky v [revidovaném RVP ZV](${RVP}) na konci 9. ročníku: „V blokově orientovaném programovacím jazyce vytvoří přehledný program, používá opakování, větvení programu, proměnné.“`}
        </P>
        <P>Otázky do hodiny:</P>
        <Seznam
          polozky={[
            'Proč každému vyjde jiná správná hranice?',
            'Co by se stalo, kdybychom z programu vymazali `else` i s příkazem uvnitř?',
            'Kde doma nebo ve škole něco funguje stejně?',
          ]}
        />
      </>
    ),
  },
]

export default function Page() {
  return (
    <NavodStranka
      slug={SLUG}
      oddily={oddily}
      lekce={{ adresa: LEKCE.nocniSvetlo, tlacitko: 'Postavit v prohlížeči' }}
      zaver={{
        nadpis: 'Zkus si ho nejdřív v prohlížeči',
        text: 'V učebně ti lekce zkontroluje zapojení i program. Je zdarma a otevřeš ji bez registrace.',
      }}
      zdroje={[
        {
          nazev: 'Učebna Weeks: lekce Noční světlo',
          url: lekce,
          kCemu: 'zapojení a základní program, obojí ověřené v simulátoru učebny',
        },
        { nazev: 'Wokwi: wokwi-photoresistor-sensor', url: WOKWI, kCemu: 'hodnoty modulu podle osvětlení (anglicky)' },
        { nazev: 'Revidované RVP ZV: Informatika', url: RVP, kCemu: 'očekávané výstupy pro 2. stupeň' },
      ]}
    />
  )
}
