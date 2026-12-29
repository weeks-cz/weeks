import { NavodStranka, navodMetadata, type Oddil } from '@/components/navody/NavodStranka'
import { P, Seznam, Tabulka } from '@/components/navody/Text'
import { Faq } from '@/components/w2/Faq'
import { LEKCE, doUcebny } from '@/lib/navody'

const SLUG = 'arduino-pro-deti'
export const metadata = navodMetadata(SLUG)

const kurz = doUcebny(LEKCE.kurz, SLUG)
const nocniSvetlo = '/navody/nocni-svetlo-arduino'

const DOTAZY = [
  {
    question: 'Musí dítě umět anglicky?',
    answer:
      'Příkazy Arduina jsou anglická slova, třeba delay nebo digitalWrite. V naší učebně je zbytek česky a u každé lekce je tahák, co který příkaz dělá. Kdo na psaní kódu ještě není, složí program z českých bloků.',
  },
  {
    question: 'Musí předtím projít Scratch?',
    answer:
      'Nemusí. Kdo Scratch zná, bude mít výhodu, protože už ví, co je opakování a podmínka. První lekce ale začíná od nuly.',
  },
  {
    question: 'Stačí tablet nebo telefon?',
    answer: 'Učebna se na telefonu otevře, ale součástky se skládají přetahováním. Lepší je počítač nebo notebook s myší.',
  },
  {
    question: 'Musím tomu rozumět já?',
    answer:
      'Ne. Lekce vede dítě po krocích, sama zkontroluje zapojení i program a poradí, když se zasekne. S opravdovou stavebnicí doma už se hodí, když u prvního zapojování budete.',
  },
]

const oddily: Oddil[] = [
  {
    id: 'kratce',
    nazev: 'Krátká odpověď',
    obsah: (
      <Seznam
        polozky={[
          '**Věk:** prodejci uvádějí u startovacích sad s Arduinem věk od 10 nebo 11 let. Naše online učebna, kde se dítě nemusí starat o skutečné součástky, je pro děti od 9 let.',
          '**První krok:** nekupujte zatím nic. Nechte dítě zapojit první obvod v prohlížeči. Zabere to asi 20 minut a poznáte, jestli ho to baví.',
          '**Nákup:** až když se bude chtít vracet. Seznam součástek je níž.',
        ]}
      />
    ),
  },
  {
    id: 'co-je-arduino',
    nazev: 'Co je Arduino',
    obsah: (
      <>
        <P>
          Arduino je malá deska s čipem a řadou zdířek, kterým se říká piny. Do pinů se zapojují součástky: světýlka,
          tlačítka, bzučáky, senzory. Program, který do desky nahrajete z počítače, pak rozhoduje, co se s nimi děje.
        </P>
        <P>
          Pro dítě je na tom podstatné, že výsledek není jen na obrazovce. Napíše příkaz a na stole se rozsvítí světlo.
          Zároveň se učí dvě věci najednou, elektroniku a programování, a právě proto to bývá těžší než samotné
          programování na monitoru.
        </P>
      </>
    ),
  },
  {
    id: 'od-kolika-let',
    nazev: 'Od kolika let',
    obsah: (
      <>
        <P>Jedna správná hranice neexistuje. Takhle to uvádějí výrobci, prodejci a autoři jednotlivých nástrojů:</P>
        <Tabulka
          hlavicka={['Co', 'Doporučený věk', 'Kdo to uvádí']}
          radky={[
            ['Scratch (bloky na obrazovce)', '8 až 16 let', '[Scratch](https://scratch.mit.edu/parents/)'],
            ['micro:bit s bloky', 'od 8 let', '[micro:bit](https://microbit.org/get-started/what-is-the-microbit/)'],
            ['micro:bit v Pythonu', 'od 11 let', '[micro:bit](https://microbit.org/get-started/what-is-the-microbit/)'],
            ['Online učebna Weeks (Arduino v prohlížeči)', 'od 9 let', 'Weeks'],
            ['Startovací sada Elegoo, 63 dílů', 'od 10 let', '[Datart](https://www.datart.cz/stavebnice-elegoo-unmck.html)'],
            [
              'Arduino Student Kit',
              'od 11 let',
              '[HWKitchen](https://www.hwkitchen.cz/arduino-student-kit-akx00025-original/)',
            ],
          ]}
        />
        <P>Víc než číslo podle nás napoví, jestli dítě:</P>
        <Seznam
          polozky={[
            'samo přečte krátké zadání a udělá, co v něm je,',
            'vydrží u jedné věci zhruba 20 minut,',
            'unese, že něco nefunguje na první pokus, a zkusí to znovu,',
            'se ptá, jak věci fungují uvnitř, nebo rádo staví podle návodu.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'microbit',
    nazev: 'Arduino, nebo micro:bit?',
    obsah: (
      <>
        <P>
          Micro:bit je druhá deska, na kterou při hledání narazíte. Rozdíl je hlavně v tom, co je na desce už hotové.
        </P>
        <Tabulka
          hlavicka={['', 'micro:bit', 'Arduino Uno']}
          radky={[
            ['Senzory', 'světlo, teplota, zvuk a pohyb zvládne měřit samotná deska', 'každý senzor se připojuje zvlášť'],
            ['Zapojování', 'na první program není potřeba', 'patří k tomu od první chvíle'],
            ['Programování', 'bloky, později Python', 'text, v naší učebně i bloky'],
            ['Hodí se pro dítě, které', 'chce rychle vidět výsledek', 'chce vědět, jak je obvod postavený'],
          ]}
        />
        <P>
          Pokud dítě micro:bit zná ze školy, není Arduino krok zpátky. Přibude skutečné zapojování a psaný kód.
        </P>
      </>
    ),
  },
  {
    id: 'bez-nakupu',
    nazev: 'Jak začít bez nákupu',
    obsah: (
      <>
        <P>
          Zapojení i program se dají vyzkoušet v simulátoru. Dítě přetahuje součástky na desku, spojuje je drátky a
          spustí program stejně, jako by ho nahrálo do skutečného Arduina. Nemá se co spálit ani ztratit.
        </P>
        <Seznam
          cislovany
          polozky={[
            `Otevřete na počítači [první lekci v učebně](${doUcebny(LEKCE.prvni, SLUG)}). Je zdarma a nepotřebuje registraci.`,
            'Dítě zapojí LED s rezistorem a napíše krátký program. Vybere si, jestli z bloků, nebo v kódu.',
            'Nechte ho dělat samo. Když se zasekne, má v lekci tlačítko „Nevím si rady“ a nápovědy jdou jedna po druhé.',
            'Druhý den se zeptejte, jestli chce pokračovat. To je lepší test než nadšení první minutu.',
          ]}
        />
        <P>
          {`[Celý kurz](${kurz}) má 7 lekcí po 20 až 30 minutách: LED, blikání, tlačítko, semafor, plynulý jas, zvuk a nakonec noční světlo, které se samo rozsvítí ve tmě. Účet zakládá rodič a je potřeba až na uložení postupu a certifikát.`}
        </P>
      </>
    ),
  },
  {
    id: 'co-koupit',
    nazev: 'Co koupit, až ho to chytne',
    obsah: (
      <>
        <P>Z těchto dílů se skládá všech sedm projektů v našem kurzu:</P>
        <Seznam
          polozky={[
            'deska Arduino Uno nebo kompatibilní a USB kabel k počítači,',
            'nepájivé pole (breadboard), do kterého se součástky jen zasouvají,',
            'červená, žlutá a zelená LED,',
            'tři rezistory 220 Ω, ke každé LED jeden,',
            'tlačítko a piezo bzučák,',
            'modul s fotorezistorem, který má výstup označený AO,',
            'propojovací vodiče: na nepájivé pole s kolíky na obou koncích, k modulu podle toho, jaký má konektor.',
          ]}
        />
        <P>
          Většinu z toho mívají startovací sady pohromadě. Než sadu koupíte, porovnejte její obsah se seznamem. Hlavně
          fotorezistor bývá někdy jen jako samotná součástka se dvěma nožičkami, ne jako modul. I ta se dá použít, jen se
          zapojuje jinak.
        </P>
        <P>
          Moduly s fotorezistorem navíc neměří všechny stejně. Naše učebna počítá s tím, že ve tmě přijde malé číslo, ale
          třeba [modul popsaný u simulátoru Wokwi](https://docs.wokwi.com/parts/wokwi-photoresistor-sensor) posílá ve tmě
          naopak velké. Na stole se pak v programu otočí znaménko a upraví hranice.
        </P>
        <P>
          Pro představu o ceně: Arduino Student Kit stál v obchodě HWKitchen 29. 12. 2026 celkem 1 859 Kč a byl
          vyprodaný. Sady s kompatibilní deskou se prodávají také, ceny si ověřte přímo v obchodě.
        </P>
      </>
    ),
  },
  {
    id: 'bezpecnost',
    nazev: 'Na co dát doma pozor',
    obsah: (
      <Seznam
        polozky={[
          '**Napájejte jen z USB.** Všechny projekty z kurzu si vystačí s napětím 5 V z počítače. Nic z nich nepatří do zásuvky na 230 V.',
          '**Odpojit, přepojit, připojit.** Než dítě přendá drátek, ať vytáhne USB kabel.',
          '**LED vždy s rezistorem.** Bez něj jí proteče moc velký proud a může se zničit. Podrobně to vysvětluje [Bastlírna HWKitchen](https://bastlirna.hwkitchen.cz/proc-musim-u-led-pouzit-rezistor/).',
          '**Malé díly mimo dosah malých sourozenců.** LED a rezistory jsou drobné a dají se spolknout.',
        ]}
      />
    ),
  },
  {
    id: 'nefunguje',
    nazev: 'Když to nefunguje',
    obsah: (
      <>
        <P>Než začnete hledat chybu v programu, zkontrolujte společně tohle:</P>
        <Seznam
          cislovany
          polozky={[
            'Je LED správně otočená? Delší nožička patří směrem k pinu, kratší k zemi (GND).',
            'Vede z obvodu drátek zpátky na GND? Bez něj proud neteče.',
            'Je v programu stejné číslo pinu, do jakého je drátek opravdu zapojený?',
          ]}
        />
      </>
    ),
  },
  {
    id: 'co-dal',
    nazev: 'Co dál',
    obsah: (
      <P>
        {`Po prvních lekcích je dobrý cíl [noční světlo s Arduinem](${nocniSvetlo}). Je na něm vidět, k čemu je senzor, a dá se ukázat ostatním. A pokud by dítě radši stavělo ve skupině s lektorem, elektronika s Arduinem je součástí našeho [tábora 3D tisku a elektroniky](/tabory/3d-tisk-a-elektronika) pro děti od 9 do 15 let.`}
      </P>
    ),
  },
  { id: 'dotazy', nazev: 'Časté dotazy', obsah: <Faq dotazy={DOTAZY} /> },
]

export default function Page() {
  return (
    <NavodStranka
      slug={SLUG}
      oddily={oddily}
      lekce={{ adresa: LEKCE.prvni, tlacitko: 'Otevřít první lekci' }}
      zaver={{
        nadpis: 'Zjistěte to za 20 minut',
        text: 'První lekce je zdarma, bez registrace a bez nákupu součástek. Nejlíp na počítači s myší.',
      }}
      zdroje={[
        { nazev: 'Scratch: informace pro rodiče', url: 'https://scratch.mit.edu/parents/', kCemu: 'věk 8 až 16 let' },
        {
          nazev: 'micro:bit: What is the micro:bit?',
          url: 'https://microbit.org/get-started/what-is-the-microbit/',
          kCemu: 'věk a co deska měří',
        },
        {
          nazev: 'Datart: stavebnice Elegoo',
          url: 'https://www.datart.cz/stavebnice-elegoo-unmck.html',
          kCemu: 'věk od 10 let',
        },
        {
          nazev: 'HWKitchen: Arduino Student Kit',
          url: 'https://www.hwkitchen.cz/arduino-student-kit-akx00025-original/',
          kCemu: 'věk od 11 let a cena k 29. 12. 2026',
        },
        {
          nazev: 'Bastlírna HWKitchen: Proč musím u LED použít rezistor?',
          url: 'https://bastlirna.hwkitchen.cz/proc-musim-u-led-pouzit-rezistor/',
          kCemu: 'proud LED bez rezistoru',
        },
        {
          nazev: 'Wokwi: wokwi-photoresistor-sensor',
          url: 'https://docs.wokwi.com/parts/wokwi-photoresistor-sensor',
          kCemu: 'co modul posílá ve tmě a na světle (anglicky)',
        },
        { nazev: 'Kurz Elektronika a IoT v učebně Weeks', url: kurz, kCemu: 'obsah a délka lekcí, seznam součástek' },
      ]}
    />
  )
}
