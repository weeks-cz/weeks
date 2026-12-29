import { StrankaOdkazu } from '@/components/registration/StrankaOdkazu'
import { SmazatObsah } from './SmazatObsah'

/** Odkaz z e-mailu „Smazat rozepsanou přihlášku“. Maže až tlačítko. */
export default function SmazatPage() {
  return (
    <StrankaOdkazu nadpis="Smazat rozepsanou přihlášku">
      <SmazatObsah />
    </StrankaOdkazu>
  )
}
