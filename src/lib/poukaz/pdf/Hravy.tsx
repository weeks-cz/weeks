import { Page, View, Text, Image, Svg, Rect } from '@react-pdf/renderer'
import type { PoukazData } from '../data'
import { B, logo, obrazek, Prechod, Linky, Radky, velikostJmena } from './styl'

/**
 * Hravý poukaz: pastelový podklad, ilustrace robota (3D „clay“ styl
 * z vánočního reelu) a barevné odrážky. Texty jsou stejné jako na klasickém
 * poukazu (Pro, Věnování, Co dítě na táboře čeká) — herní slovník („hráč“,
 * „mise“) Lukáš 2026-12-04 zamítl. Tábor, termín a místo stojí nahoře.
 * A4 na výšku, jednostranný.
 */
const W = 595.28
const H = 841.89
const OKRAJ = 36
/** Šířka ilustrace; výška je 2/3 (robot.jpg má poměr 3 : 2). */
const ROBOT_S = 236

const BARVY = {
  nebe: '#e3f2fd',
  levandule: '#ede9fe',
  cervena: '#e5484d',
  zelena: '#16a34a',
  zluta: '#f59e0b',
}

/** Pixelová kostička jako odrážka (hravější než fajfka). */
function Kosticka({ barva }: { barva: string }) {
  return (
    <Svg width={9} height={9}>
      <Rect x={0} y={0} width={9} height={9} rx={1.5} fill={barva} />
      <Rect x={2} y={2} width={3} height={3} fill="#ffffff" fillOpacity={0.55} />
    </Svg>
  )
}

export function Hravy({ d }: { d: PoukazData }) {
  const vanocni = d.edice === 'vanocni'
  const robot = obrazek(vanocni ? 'robot' : 'robot-celorocni')
  // Červená patřila k čepici; celoroční edice drží indigo a tyrkysovou.
  const vyrazna = vanocni ? BARVY.cervena : B.primary
  const treti = vanocni ? BARVY.cervena : '#7c3aed'
  return (
    <Page size="A4" style={{ fontFamily: 'DM Sans', color: B.ink }}>
      <Prechod sirka={W} vyska={H} id="podkladHravy" od={BARVY.nebe} do={BARVY.levandule} smer="dolu" />

      <View style={{ paddingTop: 30, paddingHorizontal: OKRAJ }}>
        {/* Logo v bílém čipu, vpravo štítek */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12 }}>
            <Image src={logo()} style={{ width: 25, height: 17 }} />
            <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 13, color: B.primary900, marginLeft: 6 }}>Weeks</Text>
          </View>
          <View style={{ marginLeft: 'auto', backgroundColor: vyrazna, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 13 }}>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11, color: '#ffffff' }}>Dárkový poukaz</Text>
          </View>
        </View>

        {/* Tábor nahoře a velkým písmem, ilustrace vedle v původním poměru 3 : 2
            (žádný objectFit „cover“ — react-pdf obrázek neořízne a přeteče). */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 26 }}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: 12.5, color: B.primary }}>Týden letního IT tábora</Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 31, lineHeight: 1.08, color: B.primary900, marginTop: 6, letterSpacing: -0.5 }}>
              {d.taborNazev}
            </Text>
          </View>
          {robot ? (
            <Image src={robot} style={{ width: ROBOT_S, height: ROBOT_S / 1.5, borderRadius: 16 }} />
          ) : (
            <Prechod sirka={ROBOT_S} vyska={ROBOT_S / 1.5} id="nahradaHravy" zaobleni={16} />
          )}
        </View>

        <View style={{ flexDirection: 'row', marginTop: 22 }}>
          <Dlazdice stitek="Termín" text={d.termin} barva={B.primary} />
          <Dlazdice stitek="Místo" text={d.misto} barva={B.accent700} stred />
          <Dlazdice stitek="Kdy" text={d.provoz} barva={treti} />
        </View>
      </View>

      {/* Bílá karta: pro koho, věnování, co dítě čeká */}
      <View style={{ marginTop: 26, marginHorizontal: OKRAJ - 10, backgroundColor: '#ffffff', borderRadius: 22, paddingVertical: 28, paddingHorizontal: 26 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 14, color: B.primary, marginBottom: 5 }}>Pro</Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            {d.recipientName ? (
              <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: velikostJmena(d.recipientName, 27), color: B.primary900 }}>{d.recipientName}</Text>
            ) : (
              <Linky pocet={1} rozestup={30} />
            )}
          </View>
        </View>

        <View
          style={{
            marginTop: 18,
            borderWidth: 1.4,
            borderColor: '#c4b5fd',
            borderStyle: 'dashed',
            borderRadius: 12,
            paddingVertical: 11,
            paddingHorizontal: 14,
            minHeight: 136,
          }}
        >
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11, color: '#7c3aed', marginBottom: 4 }}>Věnování</Text>
          {d.dedication ? (
            <Radky text={d.dedication} style={{ fontSize: 13, lineHeight: 1.5, fontStyle: 'italic', color: B.ink }} />
          ) : (
            <Linky pocet={4} rozestup={24} />
          )}
        </View>

        <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 14, color: B.primary900, marginTop: 22, marginBottom: 8 }}>
          Co dítě na táboře čeká
        </Text>
        {d.coCeka.map((bod, i) => (
          <View key={i} style={{ flexDirection: 'row', marginBottom: 6, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 3 }}>
              <Kosticka barva={[B.primary, B.accent, treti][i % 3]} />
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 1.4, marginLeft: 9, flex: 1 }}>{bod}</Text>
          </View>
        ))}
        {d.odnese && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ marginTop: 2.5 }}>
              <Kosticka barva={BARVY.zluta} />
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 1.4, marginLeft: 9, flex: 1 }}>
              <Text style={{ fontWeight: 700 }}>Odnese si: </Text>
              {d.odnese}
            </Text>
          </View>
        )}
      </View>

      {/* Patička */}
      <View style={{ position: 'absolute', left: OKRAJ, right: OKRAJ, bottom: 24, flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 12, color: B.primary900 }}>{d.web}</Text>
          <Text style={{ fontSize: 8, color: B.muted, marginTop: 2 }}>
            {d.email} · {d.telefon}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 7.5, color: B.muted }}>Číslo objednávky</Text>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11.5, letterSpacing: 0.6 }}>{d.cislo}</Text>
        </View>
      </View>
    </Page>
  )
}

function Dlazdice({ stitek, text, barva, stred }: { stitek: string; text: string; barva: string; stred?: boolean }) {
  return (
    <View
      style={{
        flex: 1,
        marginHorizontal: stred ? 7 : 0,
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 10,
        backgroundColor: '#ffffff',
        borderLeftWidth: 3,
        borderLeftColor: barva,
      }}
    >
      <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 8, color: barva, letterSpacing: 1.4, textTransform: 'uppercase' }}>{stitek}</Text>
      <Text style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: 12, marginTop: 3, lineHeight: 1.25 }}>{text}</Text>
    </View>
  )
}
