'use client'

import type { ReactNode } from 'react'
import { trackUcebnaClick } from '@/lib/analytics'
import { doUcebny } from '@/lib/navody'

/** Odkaz z návodu do učebny: nese UTM značku a měří klik (`ucebna_click`). */
export function OdkazUcebna({
  adresa,
  navod,
  className,
  children,
}: {
  adresa: string
  navod: string
  className?: string
  children: ReactNode
}) {
  return (
    <a className={className} href={doUcebny(adresa, navod)} onClick={() => trackUcebnaClick('navod', navod)}>
      {children}
    </a>
  )
}
