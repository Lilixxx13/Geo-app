/* Karty „Co tam jest”: cechy miejsc, opisy w stylu matury i zdania prawda/fałsz. */
import { geoDistance } from 'd3-geo'
import type { Mapa, Obiekt } from '../mapa/dane.ts'
import { PANSTWA, WOJEWODZTWA, type RodzajMiejsca } from './lista.ts'
import surowe from './dane.json'

export type Dziedzina = 'przyroda' | 'rolnictwo' | 'surowce' | 'ludnosc' | 'gospodarka'
export const DZIEDZINY: [Dziedzina, string][] = [['przyroda', 'Przyroda'], ['rolnictwo', 'Rolnictwo'], ['surowce', 'Surowce i energia'], ['ludnosc', 'Ludność'], ['gospodarka', 'Gospodarka']]
export interface Miejsce {
  id: string
  /** opis bez nazwy i wyjaśnienie, co przesądza o odpowiedzi */
  opisy: { t: string; klucz: string }[]
  /** t: cecha, d: przyczyna albo skutek */
  cechy: { k: Dziedzina; t: string; d: string }[]
  pf: { t: string; p: boolean; w: string }[]
  nie_myl: { z: string; czym: string }
  zrodla: string[]
}
export const MIEJSCA = surowe as Miejsce[]
export const poNazwie = new Map(MIEJSCA.map((m) => [m.id, m]))
export const nazwyRodzaju = (r: RodzajMiejsca) => (r === 'panstwa' ? PANSTWA : WOJEWODZTWA)
export const obiektMiejsca = (mapa: Mapa, r: RodzajMiejsca, n: string): Obiekt | undefined => mapa.poId.get(`${r}:${n}`)

export const LITERY = ['A', 'B', 'C', 'D', 'E']
function potasuj<T>(a: T[], los: () => number): T[] {
  const w = [...a]
  for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [w[i], w[j]] = [w[j], w[i]] }
  return w
}
/** Pięć miejsc do wyboru: właściwe, to najłatwiejsze do pomylenia i trzy inne, które zmieszczą się razem na jednym widoku mapy. */
export function kandydaci(mapa: Mapa, r: RodzajMiejsca, n: string, los = Math.random): Obiekt[] {
  const cel = obiektMiejsca(mapa, r, n)!, m = poNazwie.get(n)
  const wybrane = [cel], pomyl = m && obiektMiejsca(mapa, r, m.nie_myl.z)
  if (pomyl && pomyl !== cel) wybrane.push(pomyl)
  const reszta = nazwyRodzaju(r).map((x) => obiektMiejsca(mapa, r, x)).filter((o): o is Obiekt => !!o && !wybrane.includes(o))
    .map((o) => ({ o, d: geoDistance(cel.p, o.p) })).sort((a, b) => a.d - b.d)
  // z ośmiu najbliższych losujemy, żeby zestaw był za każdym razem trochę inny
  wybrane.push(...potasuj(reszta.slice(0, 8), los).slice(0, LITERY.length - wybrane.length).map((x) => x.o))
  // litery idą z zachodu na wschód, jak na mapach w arkuszach
  return wybrane.sort((a, b) => a.p[0] - b.p[0])
}
