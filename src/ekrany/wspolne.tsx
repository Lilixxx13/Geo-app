import { useEffect, useState, type ReactNode } from 'react'
import { DZIALY, wczytajMape, type Mapa, type Obiekt, type Warstwa } from '../mapa/dane.ts'
import { MIEJSCA_IDS } from '../miejsca/lista.ts'
import { SKALY } from '../skaly/dane.ts'
import { UMIE, type Wpis } from '../nauka/powtorki.ts'

export function useMapa(): { mapa: Mapa | null; blad: boolean; ponow: () => void } {
  const [mapa, setMapa] = useState<Mapa | null>(null), [blad, setBlad] = useState(false), [proba, setProba] = useState(0)
  useEffect(() => {
    let zyje = true
    wczytajMape().then((m) => { if (zyje) { setMapa(m); setBlad(false) } }, () => { if (zyje) setBlad(true) })
    return () => { zyje = false }
  }, [proba])
  return { mapa, blad, ponow: () => { setBlad(false); setProba((n) => n + 1) } }
}
export const Powrot = ({ cls = '' }: { cls?: string }) => (
  <a href="#/" aria-label="Wróć na start" className={'kolo ciemne ' + cls}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.5 4 6.5 10l6 6" /></svg>
  </a>
)
export const BladMapy = ({ ponow }: { ponow: () => void }) => (
  <div className="blad" role="alert"><p>Nie udało się wczytać mapy. Sprawdź połączenie z internetem.</p><button className="guzik" onClick={ponow}>Spróbuj ponownie</button></div>
)
export interface Dzial { n: string; ids: string[]; href: string; umie: number; wTrakcie: number }
/** Ile ostatnich działów z listy nie ma swojej warstwy na mapie. */
export const POZA_MAPA = 2
export function policzDzialy(mapa: Mapa, p: Record<string, Wpis>): Dzial[] {
  const poWarstwie = new Map<Warstwa, Obiekt[]>()
  for (const o of mapa.obiekty) { const l = poWarstwie.get(o.z); if (l) l.push(o); else poWarstwie.set(o.z, [o]) }
  const zbuduj = (n: string, ids: string[], href: string): Dzial => ({ n, ids, href, umie: ids.filter((i) => (p[i]?.l ?? 0) >= UMIE).length, wTrakcie: ids.filter((i) => p[i] && p[i].l < UMIE).length })
  return [
    ...DZIALY.map((d) => zbuduj(d.n, d.warstwy.flatMap((w) => (poWarstwie.get(w) ?? []).map((o) => o.id)), `#/mapa/${d.start[0]}/${d.start[1]}`)),
    zbuduj('Co tam jest: państwa i województwa', MIEJSCA_IDS, '#/miejsca/panstwa'),
    zbuduj('Skały i minerały', SKALY.map((s) => 'skaly:' + s.id), '#/skaly'),
  ]
}
export const Wiersz = ({ children }: { children: ReactNode }) => <div className="wiersz">{children}</div>
