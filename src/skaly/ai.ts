/* Dodatkowa ocena uzasadnienia przez AI. Skrypt z ocena.ts ocenia od razu i bez internetu, AI tylko dopisuje swoje uwagi.
 * AI działa, gdy wszystkie trzy warunki są spełnione: właściciel aplikacji ją włączył, osoba jest zalogowana i zgodziła się na tym urządzeniu. */
import { useEffect, useSyncExternalStore } from 'react'
import { useKonto, wywolaj, zeton } from '../konto/konto.ts'
import type { Tryb } from './dane.ts'

export interface OcenaAI { jest: boolean[]; bledy: string[]; komentarz: string }
interface StanAI {
  /** czy właściciel włączył AI dla wszystkich; null: nie wiadomo (bez logowania albo bez internetu) */
  wlaczona: boolean | null
  /** czy zalogowana osoba może włączać i wyłączać AI */
  wlasciciel: boolean
  dzis?: number
  limit?: number
  /** zgoda na tym urządzeniu; null: jeszcze nie pytaliśmy */
  zgoda: boolean | null
}
const KLUCZ = 'geo-app-ai'
const zgoda = () => { try { const x = localStorage.getItem(KLUCZ); return x === 'tak' ? true : x === 'nie' ? false : null } catch { return null } }
const PUSTY = { wlaczona: null, wlasciciel: false, dzis: undefined, limit: undefined }
let stan: StanAI = { ...PUSTY, zgoda: zgoda() }, bezKlucza = false
const sluchacze = new Set<() => void>()
const ustaw = (z: Partial<StanAI>) => { stan = { ...stan, ...z }; sluchacze.forEach((f) => f()) }

export async function odswiezAI() {
  const r = await wywolaj<{ wlaczona: boolean; wlasciciel: boolean; dzis: number | null; limit: number | null }>('stan_ai').catch(() => null)
  if (r?.dane) ustaw({ wlaczona: r.dane.wlaczona, wlasciciel: r.dane.wlasciciel, dzis: r.dane.dzis ?? undefined, limit: r.dane.limit ?? undefined })
}
export function useAI(): StanAI {
  const { stan: konto } = useKonto()
  useEffect(() => { if (konto === 'zalogowany') void odswiezAI(); else if (konto !== 'wczytuje') ustaw(PUSTY) }, [konto])
  return useSyncExternalStore((f) => { sluchacze.add(f); return () => sluchacze.delete(f) }, () => stan)
}
export function ustawZgode(tak: boolean) {
  try { localStorage.setItem(KLUCZ, tak ? 'tak' : 'nie') } catch { /* zostaje do zamknięcia karty */ }
  ustaw({ zgoda: tak })
}
/** Główny wyłącznik, dla wszystkich. Udaje się tylko właścicielowi: pilnuje tego baza. */
export async function przelaczAI(wlacz: boolean): Promise<boolean> {
  const r = await wywolaj('ustaw_ai', { wlacz })
  if (r) { bezKlucza = false; ustaw({ wlaczona: wlacz }); void odswiezAI() }
  return !!r
}
/** Czy jest sens pytać AI teraz. */
export const aiGotowa = () => stan.wlaczona === true && !bezKlucza && navigator.onLine

/** null: AI wyłączona. 'limit': wykorzystany dzienny limit. 'klucz' (tylko dla właściciela): brak dobrego klucza API. 'blad': nie udało się. */
export async function ocenaAI(id: string, tryb: Tryb, nazwa: string, tekst: string, sygnal: AbortSignal): Promise<OcenaAI | 'limit' | 'klucz' | 'blad' | null> {
  if (!aiGotowa() || stan.zgoda !== true || !tekst.trim()) return null
  try {
    const z = await zeton()
    if (!z) return null
    const r = await fetch('/api/ocena', { method: 'POST', signal: sygnal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + z }, body: JSON.stringify({ id, tryb, nazwa, tekst }) })
    if (r.status === 403) { ustaw({ wlaczona: false }); return null }
    if (r.status === 501 || r.status === 404 || r.status === 405) { if (stan.wlasciciel) return 'klucz'; bezKlucza = true; return null }
    if (r.status === 429) return 'limit'
    if (!r.ok) return 'blad'
    const o = await r.json()
    return Array.isArray(o?.jest) && Array.isArray(o?.bledy) && typeof o?.komentarz === 'string' ? o : 'blad'
  } catch { return 'blad' }
}
