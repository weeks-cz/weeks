import { Page, View, Text, Image } from '@react-pdf/renderer'
import type { PoukazData } from '../data'
import { B, logo, obrazek, Rastr, Prechod, KresbaDilna, Fajfka, Linky, Stitek, Radky, velikostJmena } from './styl'

/**
 * Klasický poukaz: A4 na výšku, jednostranný. Bílý papír (šetří toner),
 * barevná je jen karta s názvem tábora. Ilustrace (raketa, ve vánoční edici stromek) je na bílém pozadí,
 * proto stojí na papíře, ne na přechodu.
 */
const W = 595.28
const OKRAJ = 42
const SIRKA = W - 2 * OKRAJ
const KARTA_V = 118

export function Klasik({ d }: { d: PoukazData }) {
  const vanocni = d.edice === 'vanocni'
  const ilustrace = obrazek(vanocni ? 'stromek' : 'raketa')
  return (
    <Page size="A4" style={{ fontFamily: 'DM Sans', color: B.ink, backgroundColor: B.paper }}>
      {/* Záhlaví s tečkovým rastrem */}
      <View style={{ position: 'relative', height: 84, paddingHorizontal: OKRAJ, paddingTop: 28 }}>
        <Rastr sirka={W} vyska={84} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image src={logo()} style={{ width: 43, height: 29 }} />
          <View style={{ marginLeft: 10 }}>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 22, color: B.primary900, letterSpacing: -0.4 }}>Weeks</Text>
            <Text style={{ fontSize: 8.5, color: B.muted, marginTop: 1 }}>Letní IT tábory pro děti</Text>
          </View>
          <View style={{ marginLeft: 'auto', alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 7.5, color: B.muted }}>Číslo objednávky</Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11, color: B.ink, letterSpacing: 0.6, marginTop: 1 }}>{d.cislo}</Text>
          </View>
        </View>
      </View>

      {/* Hrdina: nadpis vlevo, ilustrace vpravo */}
      <View style={{ flexDirection: 'row', paddingHorizontal: OKRAJ, alignItems: 'center', height: 222 }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11, color: B.accent700, letterSpacing: 2.2, textTransform: 'uppercase' }}>
            {vanocni ? 'Pod stromeček' : 'Tábor jako dárek'}
          </Text>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 44, lineHeight: 1, color: B.primary900, letterSpacing: -1, marginTop: 8 }}>
            Dárkový
          </Text>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 44, lineHeight: 1, color: B.primary, letterSpacing: -1 }}>poukaz</Text>
          <Text style={{ fontSize: 13, color: B.muted, marginTop: 12, lineHeight: 1.45 }}>na týden letního IT tábora</Text>
        </View>
        <View style={{ width: 210, height: 222, alignItems: 'center', justifyContent: 'center' }}>
          {ilustrace ? (
            <Image src={ilustrace} style={{ width: 200, height: 218, objectFit: 'contain' }} />
          ) : (
            <View style={{ width: 222, height: 180, position: 'relative' }}>
              <Prechod sirka={222} vyska={180} id="nahradaKlasik" zaobleni={16} />
              <View style={{ position: 'absolute', top: 18, left: 11 }}>
                <KresbaDilna sirka={200} vyska={144} />
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Karta tábora s přechodem */}
      <View style={{ marginHorizontal: OKRAJ, marginTop: 10, height: KARTA_V, position: 'relative' }}>
        <Prechod sirka={SIRKA} vyska={KARTA_V} id="kartaKlasik" zaobleni={16} />
        <View style={{ position: 'absolute', top: 0, left: 0, width: SIRKA, height: KARTA_V, paddingVertical: 18, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 22, color: '#ffffff', letterSpacing: -0.3 }}>{d.taborNazev}</Text>
          <View style={{ flexDirection: 'row', marginTop: 'auto' }}>
            <Udaj stitek="Termín" text={d.termin} sirka={150} />
            <Udaj stitek="Místo" text={d.misto} sirka={178} />
            <Udaj stitek="Kdy" text={d.provoz} />
          </View>
        </View>
      </View>

      {/* Pro koho + věnování */}
      <View style={{ paddingHorizontal: OKRAJ, marginTop: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 13, color: B.primary, marginBottom: 5, width: 34 }}>Pro</Text>
          <View style={{ flex: 1 }}>
            {d.recipientName ? (
              <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: velikostJmena(d.recipientName, 26), color: B.primary900, letterSpacing: -0.3 }}>
                {d.recipientName}
              </Text>
            ) : (
              <Linky pocet={1} rozestup={32} />
            )}
          </View>
        </View>

        <View style={{ marginTop: 16, backgroundColor: B.tint, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, height: 104 }}>
          <Stitek barva={B.primary}>Věnování</Stitek>
          {d.dedication ? (
            <Radky text={d.dedication} style={{ fontSize: 12, lineHeight: 1.45, fontStyle: 'italic', color: B.ink }} />
          ) : (
            <Linky pocet={3} rozestup={24} />
          )}
        </View>
      </View>

      {/* Co dítě čeká */}
      <View style={{ paddingHorizontal: OKRAJ, marginTop: 18 }}>
        <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 12, color: B.primary900, marginBottom: 7 }}>Co dítě na táboře čeká</Text>
        {d.coCeka.map((bod, i) => (
          <View key={i} style={{ flexDirection: 'row', marginBottom: 5, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 1.5 }}>
              <Fajfka />
            </View>
            <Text style={{ fontSize: 10.5, lineHeight: 1.4, marginLeft: 7, flex: 1, color: B.ink }}>{bod}</Text>
          </View>
        ))}
        {d.odnese && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ marginTop: 1.5 }}>
              <Fajfka barva={B.cta} />
            </View>
            <Text style={{ fontSize: 10.5, lineHeight: 1.4, marginLeft: 7, flex: 1, color: B.ink }}>
              <Text style={{ fontWeight: 700 }}>Odnese si: </Text>
              {d.odnese}
            </Text>
          </View>
        )}
      </View>

      {/* Patička */}
      <View
        style={{
          position: 'absolute',
          left: OKRAJ,
          right: OKRAJ,
          bottom: 34,
          borderTopWidth: 2,
          borderTopColor: B.primary,
          paddingTop: 9,
          flexDirection: 'row',
          alignItems: 'flex-end',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 12, color: B.primary900 }}>{d.web}</Text>
          <Text style={{ fontSize: 8.5, color: B.muted, marginTop: 2 }}>
            {d.email} · {d.telefon}
          </Text>
        </View>
        <Text style={{ fontSize: 7.5, color: B.muted, width: 230, textAlign: 'right', lineHeight: 1.4 }}>
          Poukaz je zaplacený a platí pro uvedený termín. Podrobnosti před táborem pošleme e-mailem tomu, kdo poukaz objednal.
        </Text>
      </View>
    </Page>
  )
}

function Udaj({ stitek, text, sirka }: { stitek: string; text: string; sirka?: number }) {
  return (
    <View style={sirka ? { width: sirka, paddingRight: 10 } : { flex: 1 }}>
      <Text style={{ fontFamily: 'DM Sans', fontWeight: 700, fontSize: 7.5, letterSpacing: 1.1, color: '#ffffff', opacity: 0.75, textTransform: 'uppercase' }}>
        {stitek}
      </Text>
      <Text style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: 11.5, lineHeight: 1.25, color: '#ffffff', marginTop: 2 }}>{text}</Text>
    </View>
  )
}
