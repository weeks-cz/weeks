import { StrankaOdkazu } from '@/components/registration/StrankaOdkazu'
import { PokracovatObsah } from './PokracovatObsah'

/** Odkaz z e-mailu „Dokončit přihlášku“. Nic nemaže ani nespotřebuje. */
export default function PokracovatPage() {
  return (
    <StrankaOdkazu nadpis="Pokračovat v přihlášce">
      <PokracovatObsah />
    </StrankaOdkazu>
  )
}
