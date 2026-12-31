import type { Geometry, Position } from 'geojson'
import { zapamietajNazwy } from '../nauka/nazwy.ts'

export type Zakres = 'P' | 'E' | 'S'
export type Warstwa =
  | 'panstwa' | 'stolice' | 'wojewodztwa' | 'stolicewoj' | 'krainy' | 'rzeki' | 'jeziora' | 'gory' | 'wyzyny' | 'niziny' | 'kotliny'
  | 'morza' | 'wyspy' | 'polwyspy' | 'ciesniny' | 'zatoki' | 'przyladki'

export interface Obiekt {
  id: string
  z: Warstwa
  n: string
  /** inne przyjmowane nazwy */
  a: string[]
  /** punkt, który na pewno leży na obiekcie [długość, szerokość] */
  p: [number, number]
  g: Geometry
  /** państwo albo województwo, którego to stolica */
  k?: string
  /** krótki dopisek pokazywany po odpowiedzi */
  u?: string
  zakresy: string
}
export interface Kraj { n: string; q: number; c: string; i: string; p: [number, number]; g: Geometry }
export interface Mapa {
  kraje: Kraj[]
  krajeLo: { n: string; g: Geometry }[]
  woj: { n: string; p: [number, number]; g: Geometry }[]
  jeziora: Geometry[]
  rzeki: Geometry[]
  obiekty: Obiekt[]
  poId: Map<string, Obiekt>
}

export const NAZWY_WARSTW: Record<Warstwa, string> = {
  panstwa: 'Państwa', stolice: 'Stolice', wojewodztwa: 'Województwa', stolicewoj: 'Stolice województw', krainy: 'Krainy', rzeki: 'Rzeki',
  jeziora: 'Jeziora', gory: 'Góry', wyzyny: 'Wyżyny', niziny: 'Niziny', kotliny: 'Kotliny i pustynie', morza: 'Morza', wyspy: 'Wyspy',
  polwyspy: 'Półwyspy', ciesniny: 'Cieśniny i kanały', zatoki: 'Zatoki', przyladki: 'Przylądki i rowy',
}
export const PYTANIA: Record<Warstwa, string> = {
  panstwa: 'Jakie to państwo?', stolice: 'Jaka to stolica?', wojewodztwa: 'Jakie to województwo?', stolicewoj: 'Jakie to miasto?', krainy: 'Jaka to kraina?',
  rzeki: 'Jaka to rzeka?', jeziora: 'Jakie to jezioro?', gory: 'Jakie to góry?', wyzyny: 'Jaka to wyżyna?', niziny: 'Jaka to nizina?',
  kotliny: 'Co to jest?', morza: 'Jakie to morze?', wyspy: 'Jaka to wyspa?', polwyspy: 'Jaki to półwysep?', ciesniny: 'Co to jest?', zatoki: 'Jaka to zatoka?', przyladki: 'Co to jest?',
}
export const ZAKRESY: { k: Zakres; n: string; warstwy: Warstwa[]; rot: [number, number]; z: number }[] = [
  { k: 'P', n: 'Polska', rot: [-19.3, -52.1], z: 11, warstwy: ['wojewodztwa', 'stolicewoj', 'krainy', 'rzeki', 'jeziora'] },
  { k: 'E', n: 'Europa', rot: [-14, -52], z: 2.8, warstwy: ['panstwa', 'stolice', 'rzeki', 'jeziora', 'gory', 'wyzyny', 'niziny', 'morza', 'wyspy', 'polwyspy', 'ciesniny', 'zatoki'] },
  { k: 'S', n: 'Świat', rot: [-20, -20], z: 1, warstwy: ['panstwa', 'stolice', 'rzeki', 'jeziora', 'gory', 'wyzyny', 'niziny', 'kotliny', 'morza', 'wyspy', 'polwyspy', 'ciesniny', 'zatoki', 'przyladki'] },
]
/** Działy na ekranie startowym i w postępie: suma wszystkich obiektów danych warstw. */
export const DZIALY: { n: string; warstwy: Warstwa[]; start: [Zakres, Warstwa] }[] = [
  { n: 'Państwa i stolice', warstwy: ['panstwa', 'stolice'], start: ['E', 'panstwa'] },
  { n: 'Polska: województwa i krainy', warstwy: ['wojewodztwa', 'stolicewoj', 'krainy'], start: ['P', 'wojewodztwa'] },
  { n: 'Rzeki i jeziora', warstwy: ['rzeki', 'jeziora'], start: ['E', 'rzeki'] },
  { n: 'Góry, wyżyny, niziny', warstwy: ['gory', 'wyzyny', 'niziny', 'kotliny'], start: ['E', 'gory'] },
  { n: 'Morza, wyspy, zatoki, cieśniny', warstwy: ['morza', 'wyspy', 'polwyspy', 'zatoki', 'ciesniny', 'przyladki'], start: ['E', 'morza'] },
]

export function zlozMape(s: any): Mapa {
  const obiekty: Obiekt[] = []
  const dodaj = (o: Omit<Obiekt, 'id'>) => obiekty.push({ ...o, id: `${o.z}:${o.n}` })
  const europejskie = new Set<string>()
  for (const k of s.kraje as Kraj[]) {
    if (!k.q) continue
    const e = k.c === 'Europe'
    if (e) europejskie.add(k.n)
    dodaj({ z: 'panstwa', n: k.n, a: [], p: k.p, g: k.g, zakresy: e ? 'SE' : 'S' })
  }
  for (const w of s.woj) dodaj({ z: 'wojewodztwa', n: w.n, a: [], p: w.p, g: w.g, zakresy: 'P' })
  for (const o of s.obiekty) dodaj({ z: o.z, n: o.n, a: o.a, p: o.p, g: o.g, k: o.k, u: o.u || undefined, zakresy: o.z === 'stolice' && europejskie.has(o.k) ? 'SE' : o.o })
  zapamietajNazwy(obiekty)
  return { ...s, obiekty, poId: new Map(obiekty.map((o) => [o.id, o])) }
}

let wczytywanie: Promise<Mapa> | null = null
export function wczytajMape(): Promise<Mapa> {
  wczytywanie ??= fetch('/dane/mapa.json')
    .then((r) => { if (!r.ok) throw new Error('mapa: ' + r.status); return r.json() })
    .then(zlozMape)
    .catch((e) => { wczytywanie = null; throw e })
  return wczytywanie
}

/** Obiekty jednego zestawu. Krainy Polski obejmują też wyżyny, niziny i góry oznaczone jako polskie. */
export function zestaw(m: Mapa, zakres: Zakres, w: Warstwa): Obiekt[] {
  const pasuje = (o: Obiekt) => o.z === w || (w === 'krainy' && (o.z === 'gory' || o.z === 'wyzyny' || o.z === 'niziny'))
  return m.obiekty.filter((o) => pasuje(o) && o.zakresy.includes(zakres))
}

export function kazdyPunkt(g: Geometry, fn: (p: Position) => void) {
  const idz = (a: any) => (typeof a[0] === 'number' ? fn(a) : a.forEach(idz))
  if (g.type === 'GeometryCollection') g.geometries.forEach((x) => kazdyPunkt(x, fn))
  else idz(g.coordinates)
}
