import { Suspense } from 'react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { RegistrationForm } from '@/components/registration/RegistrationForm'
import { rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'

export default function RegistracePage() {
  return (
    <Suspense fallback={<div className="w2"><p className="nacitani">Načítání...</p></div>}>
      <Header vToku />
      <main id="obsah" className="w2">
        <RegistrationForm rozepsana={rozepsanaZapnuta()} />
      </main>
      <Footer />
    </Suspense>
  )
}
