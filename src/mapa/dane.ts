import type { Geometry, Position } from 'geojson'
import { zapamietajNazwy, type Nazwane } from '../nauka/nazwy.ts'

export type Zakres = 'P' | 'E' | 'S'
export type Warstwa =
  | 'panstwa' | 'stolice' | 'wojewodztwa' | 'stolicewoj' | 'krainy' | 'rzeki' | 'jeziora' | 'gory' | 'wyzyny' | 'niziny' | 'kotliny'
  | 'morza' | 'wyspy' | 'polwyspy' | 'ciesniny' | 'zatoki' | 'przyladki' | 'prady' | 'parki' | 'surowce' | 'elektrownie'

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
  /** typ: prąd ciepły albo zimny, rodzaj parku, stan kopalni lub elektrowni */
  t?: string
  /** co się tu wydobywa albo z czego jest prąd */
  co?: string
  zakresy: string
}
/** Surowce, które trzeba nazwać dokładniej niż „surowce skalne”. */
export const SKALNE = ['wapienie i margle', 'granit', 'bazalt', 'kaolin']
/** Odpowiedzi dobre tylko w jednym miejscu, bo tak wygląda tamtejsze złoże. */
const TYLKO_TU: Record<string, string[]> = { Chełm: ['kreda', 'kreda pisząca'], Dębno: ['ropa naftowa i gaz ziemny', 'ropa i gaz', 'gaz ziemny i ropa naftowa'], Bóbrka: ['ropa naftowa i gaz ziemny', 'ropa i gaz'] }
export function surowiecZloza(o: Obiekt): Nazwane | undefined {
  const s = SUROWCE.find((x) => x.n === o.co), tu = TYLKO_TU[o.n]
  return s && tu ? { ...s, a: [...s.a, ...tu] } : s
}
/** Góry, rzeki i miejsca, od których park ma nazwę: to jeszcze nie nazwa parku, ale też nie błąd. */
export const KRAINY_PARKOW: Record<string, string[]> = {
  tatry: ['Tatrzański'], bieszczady: ['Bieszczadzki'], pieniny: ['Pieniński'], gorce: ['Gorczański'], karkonosze: ['Karkonoski'], 'babia gora': ['Babiogórski'], magura: ['Magurski'], 'beskid niski': ['Magurski'],
  biebrza: ['Biebrzański'], narew: ['Narwiański'], drawa: ['Drawieński'], wigry: ['Wigierski'], warta: ['Ujście Warty'], wolin: ['Woliński'], bialowieza: ['Białowieski'], 'puszcza bialowieska': ['Białowieski'], 'puszcza kampinoska': ['Kampinoski'],
  ojcow: ['Ojcowski'], roztocze: ['Roztoczański'], polesie: ['Poleski'], leba: ['Słowiński'], 'gory swietokrzyskie': ['Świętokrzyski'], swietokrzyskie: ['Świętokrzyski'], lysogory: ['Świętokrzyski'], wielkopolska: ['Wielkopolski'], wielkopolskie: ['Wielkopolski'],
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
  polwyspy: 'Półwyspy', ciesniny: 'Cieśniny i kanały', zatoki: 'Zatoki', przyladki: 'Przylądki, rowy, grzbiety',
  prady: 'Prądy morskie', parki: 'Parki narodowe', surowce: 'Surowce', elektrownie: 'Elektrownie',
}
export const PYTANIA: Record<Warstwa, string> = {
  panstwa: 'Jakie to państwo?', stolice: 'Jaka to stolica?', wojewodztwa: 'Jakie to województwo?', stolicewoj: 'Jakie to miasto?', krainy: 'Jaka to kraina?',
  rzeki: 'Jaka to rzeka?', jeziora: 'Jakie to jezioro?', gory: 'Jakie to góry?', wyzyny: 'Jaka to wyżyna?', niziny: 'Jaka to nizina?',
  kotliny: 'Co to jest?', morza: 'Jakie to morze?', wyspy: 'Jaka to wyspa?', polwyspy: 'Jaki to półwysep?', ciesniny: 'Co to jest?', zatoki: 'Jaka to zatoka?', przyladki: 'Co to jest?',
  prady: 'Jaki to prąd?', parki: 'Jaki to park narodowy?', surowce: 'Co się tu wydobywa?', elektrownie: 'Jaka to elektrownia?',
}
/** Podpowiedź, jak czytać kolory na mapie. */
export const LEGENDY: Partial<Record<Warstwa, string>> = { prady: 'Czerwone linie to prądy ciepłe, niebieskie to zimne.' }
/** Surowce, o które pyta mapa, z innymi przyjmowanymi nazwami. */
export const SUROWCE: Nazwane[] = [
  { n: 'węgiel kamienny', a: [] }, { n: 'węgiel brunatny', a: ['lignit'] }, { n: 'rudy miedzi i srebro', a: ['miedź', 'ruda miedzi', 'rudy miedzi', 'miedź i srebro', 'rudy miedzi i srebra', 'srebro'] },
  { n: 'rudy cynku i ołowiu', a: ['cynk i ołów', 'cynk', 'ołów', 'rudy cynku', 'rudy ołowiu', 'ruda cynku', 'ruda ołowiu', 'rudy cynkowo-ołowiowe', 'ruda cynkowo-ołowiowa', 'ruda cynku i ołowiu', 'galena', 'sfaleryt'] }, { n: 'sól kamienna', a: ['sól', 'halit'] }, { n: 'siarka', a: ['siarka rodzima'] },
  { n: 'gaz ziemny', a: ['gaz', 'metan'] }, { n: 'ropa naftowa', a: ['ropa'] }, { n: 'wapienie i margle', a: ['wapienie', 'wapień', 'margle', 'margiel', 'wapień i margiel', 'skały wapienne', 'skała wapienna', 'surowce do produkcji cementu'] },
  { n: 'granit', a: ['granity'] }, { n: 'bazalt', a: ['bazalty'] }, { n: 'kaolin', a: ['glina kaolinowa', 'glinki kaolinowe', 'kaolinit'] },
  { n: 'wody geotermalne', a: ['woda geotermalna', 'wody termalne', 'woda termalna', 'geotermia', 'gorąca woda', 'gorące wody', 'źródła geotermalne', 'źródła termalne', 'gorące źródła', 'ciepłe źródła', 'energia geotermalna', 'wody lecznicze i termalne'] },
]
export const ZAKRESY: { k: Zakres; n: string; warstwy: Warstwa[]; rot: [number, number]; z: number }[] = [
  { k: 'P', n: 'Polska', rot: [-19.3, -52.1], z: 11, warstwy: ['wojewodztwa', 'stolicewoj', 'krainy', 'rzeki', 'jeziora', 'parki', 'surowce', 'elektrownie'] },
  { k: 'E', n: 'Europa', rot: [-14, -52], z: 2.8, warstwy: ['panstwa', 'stolice', 'rzeki', 'jeziora', 'gory', 'wyzyny', 'niziny', 'morza', 'wyspy', 'polwyspy', 'ciesniny', 'zatoki'] },
  { k: 'S', n: 'Świat', rot: [-20, -20], z: 1, warstwy: ['panstwa', 'stolice', 'rzeki', 'jeziora', 'gory', 'wyzyny', 'niziny', 'kotliny', 'morza', 'prady', 'wyspy', 'polwyspy', 'ciesniny', 'zatoki', 'przyladki'] },
]
/** Działy na ekranie startowym i w postępie: suma wszystkich obiektów danych warstw. */
export const DZIALY: { n: string; warstwy: Warstwa[]; start: [Zakres, Warstwa] }[] = [
  { n: 'Państwa i stolice', warstwy: ['panstwa', 'stolice'], start: ['E', 'panstwa'] },
  { n: 'Polska: województwa i krainy', warstwy: ['wojewodztwa', 'stolicewoj', 'krainy'], start: ['P', 'wojewodztwa'] },
  { n: 'Polska: parki, surowce, energia', warstwy: ['parki', 'surowce', 'elektrownie'], start: ['P', 'parki'] },
  { n: 'Rzeki i jeziora', warstwy: ['rzeki', 'jeziora'], start: ['E', 'rzeki'] },
  { n: 'Góry, wyżyny, niziny', warstwy: ['gory', 'wyzyny', 'niziny', 'kotliny'], start: ['E', 'gory'] },
  { n: 'Morza, wyspy, zatoki, cieśniny', warstwy: ['morza', 'wyspy', 'polwyspy', 'zatoki', 'ciesniny', 'przyladki'], start: ['E', 'morza'] },
  { n: 'Prądy morskie', warstwy: ['prady'], start: ['S', 'prady'] },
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
  for (const o of s.obiekty) dodaj({ z: o.z, n: o.n, a: o.a, p: o.p, g: o.g, k: o.k, u: o.u || undefined, t: o.t, co: o.co, zakresy: o.z === 'stolice' && europejskie.has(o.k) ? 'SE' : o.o })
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
