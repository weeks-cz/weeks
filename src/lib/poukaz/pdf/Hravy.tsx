import { Page, View, Text, Image, Svg, Rect } from '@react-pdf/renderer'
import type { PoukazData } from '../data'
import { B, logo, obrazek, Prechod, Linky, Radky } from './styl'

/**
 * Hravý poukaz: velká ilustrace robota (3D „clay“ styl z vánočního reelu),
 * pastelový podklad a herní slovník („hráč“, „mise“) pro dítě, které poukaz
 * rozbalí. A4 na výšku, jednostranný.
 */
const W = 595.28
const H = 841.89
const OKRAJ = 36
const OBR_V = 350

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
  const robot = obrazek('robot')
  return (
    <Page size="A4" style={{ fontFamily: 'DM Sans', color: B.ink }}>
      <Prechod sirka={W} vyska={H} id="podkladHravy" od={BARVY.nebe} do={BARVY.levandule} smer="dolu" />

      {/* Ilustrace přes celou šířku */}
      <View style={{ width: W, height: OBR_V, position: 'relative' }}>
        {robot ? (
          <Image src={robot} style={{ width: W, height: OBR_V, objectFit: 'cover', objectPosition: '50% 20%' }} />
        ) : (
          <Prechod sirka={W} vyska={OBR_V} id="nahradaHravy" />
        )}
        {/* Logo a štítek v bílém „čipu“, ať jsou čitelné na ilustraci */}
        <View
          style={{
            position: 'absolute',
            top: 22,
            left: OKRAJ - 6,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            borderRadius: 20,
            paddingVertical: 6,
            paddingHorizontal: 12,
          }}
        >
          <Image src={logo()} style={{ width: 25, height: 17 }} />
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 13, color: B.primary900, marginLeft: 6 }}>Weeks</Text>
        </View>
        <View
          style={{
            position: 'absolute',
            top: 22,
            right: OKRAJ - 6,
            backgroundColor: BARVY.cervena,
            borderRadius: 20,
            paddingVertical: 7,
            paddingHorizontal: 13,
          }}
        >
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 9.5, color: '#ffffff', letterSpacing: 1.6, textTransform: 'uppercase' }}>
            Dárkový poukaz
          </Text>
        </View>
      </View>

      {/* Bílá karta s obsahem, vyjede přes spodní hranu obrázku */}
      <View
        style={{
          marginTop: -34,
          marginHorizontal: OKRAJ - 10,
          backgroundColor: '#ffffff',
          borderRadius: 22,
          paddingVertical: 22,
          paddingHorizontal: 26,
        }}
      >
        <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 10, color: BARVY.zelena, letterSpacing: 2.4, textTransform: 'uppercase' }}>
          Odemčeno na léto
        </Text>
        <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 26, lineHeight: 1.1, color: B.primary900, marginTop: 5, letterSpacing: -0.4 }}>
          {d.taborNazev}
        </Text>

        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Dlazdice stitek="Termín" text={d.termin} barva={B.primary} />
          <Dlazdice stitek="Místo" text={d.misto} barva={B.accent700} stred />
          <Dlazdice stitek="Kdy" text={d.provoz} barva={BARVY.cervena} />
        </View>

        {/* Hráč */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 18 }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 11, color: BARVY.zluta, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 5 }}>
            Hráč
          </Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            {d.recipientName ? (
              <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 24, color: B.ink }}>{d.recipientName}</Text>
            ) : (
              <Linky pocet={1} rozestup={30} />
            )}
          </View>
        </View>

        {/* Zpráva */}
        <View
          style={{
            marginTop: 14,
            borderWidth: 1.4,
            borderColor: '#c4b5fd',
            borderStyle: 'dashed',
            borderRadius: 12,
            paddingVertical: 11,
            paddingHorizontal: 14,
            height: 98,
          }}
        >
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 8.5, color: '#7c3aed', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 3 }}>
            Zpráva pro hráče
          </Text>
          {d.dedication ? (
            <Radky text={d.dedication} style={{ fontSize: 11.5, lineHeight: 1.45, fontStyle: 'italic', color: B.ink }} />
          ) : (
            <Linky pocet={3} rozestup={20} />
          )}
        </View>

        {/* Mise */}
        <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 11, color: B.primary, letterSpacing: 2, textTransform: 'uppercase', marginTop: 16, marginBottom: 6 }}>
          Mise na týden
        </Text>
        {d.coCeka.map((bod, i) => (
          <View key={i} style={{ flexDirection: 'row', marginBottom: 4, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 2.5 }}>
              <Kosticka barva={[B.primary, B.accent, BARVY.cervena][i % 3]} />
            </View>
            <Text style={{ fontSize: 10, lineHeight: 1.4, marginLeft: 8, flex: 1 }}>{bod}</Text>
          </View>
        ))}
        {d.odnese && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ marginTop: 2.5 }}>
              <Kosticka barva={BARVY.zluta} />
            </View>
            <Text style={{ fontSize: 10, lineHeight: 1.4, marginLeft: 8, flex: 1 }}>
              <Text style={{ fontWeight: 700 }}>Odměna domů: </Text>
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
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: '#f4f5fb',
        borderLeftWidth: 3,
        borderLeftColor: barva,
      }}
    >
      <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 7.5, color: barva, letterSpacing: 1.4, textTransform: 'uppercase' }}>{stitek}</Text>
      <Text style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: 10.5, marginTop: 2, lineHeight: 1.25 }}>{text}</Text>
    </View>
  )
}
