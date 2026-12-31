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
/** Jak daleko od środka zestawu leży najdalsze miejsce, w radianach. Powyżej około 1,1 litera chowałaby się za brzegiem globu. */
export function rozpietosc(os: Obiekt[]): number {
  let x = 0, y = 0, h = 0
  for (const { p: [l, f] } of os) { const a = (l * Math.PI) / 180, b = (f * Math.PI) / 180; x += Math.cos(b) * Math.cos(a); y += Math.cos(b) * Math.sin(a); h += Math.sin(b) }
  const s: [number, number] = [(Math.atan2(y, x) * 180) / Math.PI, (Math.atan2(h, Math.hypot(x, y)) * 180) / Math.PI]
  return Math.max(...os.map((o) => geoDistance(s, o.p)))
}
const RAZEM = 1.05
/** Pięć miejsc do wyboru: właściwe, to najłatwiejsze do pomylenia i trzy inne, które zmieszczą się razem na jednym widoku mapy. */
export function kandydaci(mapa: Mapa, r: RodzajMiejsca, n: string, los = Math.random): Obiekt[] {
  const cel = obiektMiejsca(mapa, r, n)!, m = poNazwie.get(n)
  const zaDaleko = (o: Obiekt) => geoDistance(cel.p, o.p) > 1.9 // Kanada przy Australii byłaby po drugiej stronie globu
  const wybrane = [cel], pomyl = m && obiektMiejsca(mapa, r, m.nie_myl.z)
  if (pomyl && pomyl !== cel && !zaDaleko(pomyl)) wybrane.push(pomyl)
  const reszta = nazwyRodzaju(r).map((x) => obiektMiejsca(mapa, r, x)).filter((o): o is Obiekt => !!o && !wybrane.includes(o))
    .map((o) => ({ o, d: geoDistance(cel.p, o.p) })).sort((a, b) => a.d - b.d)
  // z ośmiu najbliższych losujemy, żeby zestaw był za każdym razem trochę inny
  for (const { o } of [...potasuj(reszta.slice(0, 8), los), ...reszta.slice(8)]) {
    if (wybrane.length < LITERY.length && !zaDaleko(o) && rozpietosc([...wybrane, o]) < RAZEM) wybrane.push(o)
  }
  // litery idą z zachodu na wschód, jak na mapach w arkuszach
  return wybrane.sort((a, b) => a.p[0] - b.p[0])
}
