/* Dodatkowa ocena uzasadnienia przez AI. Skrypt z ocena.ts ocenia od razu, AI dopisuje swoje uwagi, gdy są gotowe. */
import { zeton } from '../konto/konto.ts'
import type { Tryb } from './dane.ts'

export interface OcenaAI { jest: boolean[]; bledy: string[]; komentarz: string }
let wylaczone = false

/** null: AI niedostępna (brak logowania albo klucza). 'limit': wykorzystany dzienny limit. 'blad': nie udało się. */
export async function ocenaAI(id: string, tryb: Tryb, nazwa: string, tekst: string, sygnal: AbortSignal): Promise<OcenaAI | 'limit' | 'blad' | null> {
  if (wylaczone || !tekst.trim()) return null
  try {
    const z = await zeton()
    if (!z) return null
    const r = await fetch('/api/ocena', { method: 'POST', signal: sygnal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + z }, body: JSON.stringify({ id, tryb, nazwa, tekst }) })
    if (r.status === 501 || r.status === 404 || r.status === 405) { wylaczone = true; return null }
    if (r.status === 429) return 'limit'
    if (!r.ok) return 'blad'
    const o = await r.json()
    return Array.isArray(o?.jest) && Array.isArray(o?.bledy) && typeof o?.komentarz === 'string' ? o : 'blad'
  } catch { return 'blad' }
}
