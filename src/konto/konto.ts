/* Konto i zapis postępu w Supabase. Bez ustawionych kluczy aplikacja działa normalnie, tylko bez logowania. */
import type { SupabaseClient, Session } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { dolacz, naZmiane, poprawny, postep, wyczysc } from '../nauka/zapis.ts'

const ADRES = import.meta.env.VITE_SUPABASE_URL as string | undefined, KLUCZ = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
/** Czy autor aplikacji podłączył już bazę. */
export const skonfigurowane = !!(ADRES && KLUCZ)

export interface StanKonta {
  stan: 'brak' | 'wczytuje' | 'wylogowany' | 'zalogowany'
  email?: string
  zapis: 'zapisane' | 'zapisuje' | 'blad'
  /** komunikat o nieudanym logowaniu */
  blad?: string
}
let stan: StanKonta = { stan: skonfigurowane ? 'wczytuje' : 'brak', zapis: 'zapisane' }
const sluchacze = new Set<() => void>()
const ustaw = (z: Partial<StanKonta>) => { stan = { ...stan, ...z }; sluchacze.forEach((f) => f()) }
export const useKonto = () => useSyncExternalStore((f) => { sluchacze.add(f); return () => sluchacze.delete(f) }, () => stan)

/** Czyj postęp leży na tym urządzeniu. Bez wpisu: nikogo, więc przy logowaniu dołączy do konta. */
const WLASCICIEL = 'geo-app-konto'
const czytaj = () => { try { return localStorage.getItem(WLASCICIEL) } catch { return null } }
const zapamietaj = (id: string | null) => { try { if (id) localStorage.setItem(WLASCICIEL, id); else localStorage.removeItem(WLASCICIEL) } catch { /* bez zapisu na urządzeniu */ } }

let klient: Promise<SupabaseClient> | null = null
const baza = () => (klient ??= import('@supabase/supabase-js').then((m) => m.createClient(ADRES!, KLUCZ!, { auth: { flowType: 'pkce' } })))

let uzytkownik: string | null = null, zegar = 0, wToku: Promise<boolean> | null = null, brudne = false

/** Pobiera kopię z konta, łączy z postępem na urządzeniu i odsyła całość. */
async function synchronizuj(): Promise<boolean> {
  const id = uzytkownik
  if (!id) return false
  ustaw({ zapis: 'zapisuje' })
  try {
    const b = await baza(), { data, error } = await b.from('postep').select('dane').eq('user_id', id).maybeSingle()
    if (error) throw error
    if (uzytkownik !== id) return false
    brudne = false
    const przed = data ? JSON.stringify(poprawny(data.dane)) : ''
    if (data) dolacz(poprawny(data.dane))
    if (JSON.stringify(postep()) !== przed) {
      const { error: e } = await b.from('postep').upsert({ user_id: id, dane: postep(), zmieniono: new Date().toISOString() })
      if (e) throw e
    }
    ustaw({ zapis: 'zapisane' })
    return true
  } catch { brudne = true; ustaw({ zapis: 'blad' }); return false }
}
/** Naraz idzie najwyżej jeden zapis; zmiany zrobione w trakcie idą w następnym. */
export function zapiszNaKoncie(): Promise<boolean> {
  clearTimeout(zegar); zegar = 0
  if (wToku) { const p = wToku; return p.then(() => (brudne || zegar ? zapiszNaKoncie() : stan.zapis === 'zapisane')) }
  wToku = synchronizuj().finally(() => { wToku = null })
  return wToku
}
function zmiana() {
  if (!uzytkownik) return
  brudne = true
  clearTimeout(zegar)
  zegar = window.setTimeout(() => { void zapiszNaKoncie() }, 4000)
}
function sesja(s: Session | null) {
  const id = s?.user.id ?? null
  if (id === uzytkownik && stan.stan !== 'wczytuje') return
  uzytkownik = id
  if (!id) { ustaw({ stan: 'wylogowany', email: undefined, zapis: 'zapisane' }); return }
  const w = czytaj()
  if (w && w !== id) wyczysc() // na urządzeniu został postęp innej osoby
  zapamietaj(id)
  ustaw({ stan: 'zalogowany', email: s!.user.email, blad: undefined })
  void zapiszNaKoncie()
}

export function uruchomKonto(): () => void {
  if (!skonfigurowane) return () => {}
  let zyje = true, odepnij = () => {}
  const q = new URLSearchParams(location.search), blad = q.get('error_description') ?? q.get('error')
  if (blad) { ustaw({ blad: 'Google nie dokończył logowania. Spróbuj jeszcze raz.' }); history.replaceState(null, '', location.pathname + '#/konto') }
  baza().then((b) => {
    if (!zyje) return
    // zapytania do bazy nie mogą ruszyć wewnątrz tego powiadomienia, stąd setTimeout
    const { data } = b.auth.onAuthStateChange((_, s) => { setTimeout(() => { if (zyje) sesja(s) }) })
    odepnij = () => data.subscription.unsubscribe()
  }, () => { if (zyje) { klient = null; ustaw({ stan: 'wylogowany' }) } })
  const stop = naZmiane(zmiana)
  const widok = () => { if (uzytkownik && (document.visibilityState === 'hidden' ? brudne : true)) void zapiszNaKoncie() }
  const siec = () => { if (uzytkownik) void zapiszNaKoncie() }
  document.addEventListener('visibilitychange', widok); addEventListener('online', siec)
  return () => { zyje = false; odepnij(); stop(); clearTimeout(zegar); document.removeEventListener('visibilitychange', widok); removeEventListener('online', siec) }
}

export async function zaloguj() {
  ustaw({ blad: undefined })
  try {
    const { error } = await (await baza()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } })
    if (error) throw error
  } catch { ustaw({ blad: 'Nie udało się połączyć z logowaniem. Sprawdź internet i spróbuj ponownie.' }) }
}
/** Zwraca false, gdy ostatnich odpowiedzi nie udało się zapisać; wtedy nic nie kasuje. */
export async function wyloguj(mimoWszystko = false): Promise<boolean> {
  if (!mimoWszystko && !(await zapiszNaKoncie())) return false
  await (await baza()).auth.signOut({ scope: 'local' })
  zapamietaj(null); wyczysc()
  return true
}
/** Usuwa konto razem z postępem z serwera i z urządzenia. */
export async function usunKonto(): Promise<boolean> {
  const b = await baza(), { error } = await b.rpc('usun_konto')
  if (error) return false
  await b.auth.signOut({ scope: 'local' }).catch(() => {})
  zapamietaj(null); wyczysc()
  return true
}
/** Żeton do funkcji oceniającej. Bez zalogowania: null. */
export async function zeton(): Promise<string | null> {
  if (!uzytkownik) return null
  return (await (await baza()).auth.getSession()).data.session?.access_token ?? null
}
