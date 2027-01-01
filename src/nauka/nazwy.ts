/* Sprawdzanie wpisanej nazwy: bez wielkości liter i ogonków, w dowolnym szyku, ze skrótami i z tolerancją literówki. */
import ALIASY from './aliasy.json' with { type: 'json' }

export interface Nazwane { n: string; a: string[]; /** warstwa mapy, np. „rzeki” */ z?: string }
export type Wynik =
  | { w: 'puste' }
  | { w: 'ok' }
  | { w: 'literowka' }
  /** to tylko część nazwy, np. „śląska” (nizina czy wyżyna?) albo „Nysa” */
  | { w: 'niepelne' }
  /** nazwa dobra, ale zły rodzaj, np. „wyżyna mazowiecka”; `rodzaj` to wpisane słowo */
  | { w: 'rodzaj'; rodzaj: string }
  /** `pomylone` to inny obiekt z tego samego zestawu, którego nazwę wpisano */
  | { w: 'zle'; pomylone?: string }

/** Słowa rodzaju; te same wartości oznaczają rodzaje, które można stosować zamiennie. */
const RODZAJE: Record<string, string> = {
  gory: 'gory', masyw: 'gory', pasmo: 'gory', lancuch: 'gory', rzeka: 'rzeka', jezioro: 'jezioro', wyspa: 'wyspa', wyspy: 'wyspa', archipelag: 'wyspa', wyzyna: 'wyzyna', plaskowyz: 'wyzyna', nizina: 'nizina', morze: 'morze',
  zatoka: 'zatoka', ciesnina: 'ciesnina', kanal: 'ciesnina', polwysep: 'polwysep', przyladek: 'przyladek', kotlina: 'kotlina', pustynia: 'pustynia', row: 'row', pobrzeze: 'pobrzeze', pojezierze: 'pojezierze',
  wojewodztwo: 'wojewodztwo', prad: 'prad', elektrownia: 'elektrownia', panstwo: 'panstwo', kraj: 'panstwo', republika: 'panstwo', miasto: 'miasto', stolica: 'miasto',
}
const RODZAJ_WARSTWY: Record<string, string> = { panstwa: 'panstwo', stolice: 'miasto', stolicewoj: 'miasto', wojewodztwa: 'wojewodztwo', rzeki: 'rzeka', jeziora: 'jezioro', gory: 'gory', wyzyny: 'wyzyna', niziny: 'nizina', morza: 'morze', wyspy: 'wyspa', polwyspy: 'polwysep', ciesniny: 'ciesnina', zatoki: 'zatoka', prady: 'prad', elektrownie: 'elektrownia' }
const SKROTY: Record<string, string> = { jez: 'jezioro', wyz: 'wyzyna', niz: 'nizina', zat: 'zatoka', plw: 'polwysep', polw: 'polwysep', ciesn: 'ciesnina', przyl: 'przyladek', kotl: 'kotlina', pust: 'pustynia', pojez: 'pojezierze', poj: 'pojezierze', pobrz: 'pobrzeze', rz: 'rzeka', wys: 'wyspa', plask: 'plaskowyz', woj: 'wojewodztwo', st: 'saint' }
const NA_POCZATKU: Record<string, string> = { m: 'morze', g: 'gory', j: 'jezioro', r: 'rzeka' }
/** Skróty, których końcówka zależy od nazwy: „Korea Płn.”, „Sudan Płd.”, „Gorzów Wlkp.”. */
const KIERUNKI: Record<string, string> = { pln: 'polnocn', pld: 'poludniow', pn: 'polnocn', pd: 'poludniow', wsch: 'wschodn', zach: 'zachodn', wlk: 'wielk', w: 'wielk', wlkp: 'wielkopolsk' }
/** Słowa, które same nic nie mówią o obiekcie. */
const OGOLNE = /^(port|now[aey]|saint|san|santa|wielk.*|mal[aey]|polnocn.*|poludniow.*|wschodni.*|zachodni.*|srodkow.*|swietego|ziemia|morza|ameryki)$/

/** Nazwy z całej mapy i kilka spoza niej: wpisana dokładnie taka nazwa to pomyłka, a nie literówka („Brno” zamiast „Berno”). */
const znane = new Set(['brno', 'pinsk', 'lubin', 'wieprza', 'skandynawia', 'jawor', 'morze tasmana', 'olsztynek', 'zachodniogrenlandzki', 'grafit', 'granat', 'metal'])
/** Przymiotniki podobne do nazw parków: „Mazurski” to nie literówka w „Magurski”. */
const NIE_PARKI = new Set(['mazurski', 'podlaski', 'podolski', 'polski', 'wegierski', 'wolynski'])
export function zapamietajNazwy(l: Nazwane[]) {
  for (const o of l) {
    // sam przymiotnik z nazwy parku czy prądu („Wielkopolski”, „Norweski”) bywa literówką w nazwie czegoś innego
    const przymiotniki = o.z === 'parki' || o.z === 'prady'
    for (const v of [o.n, ...o.a]) if (!przymiotniki || /\s/.test(v)) znane.add(uprosc(v))
  }
}

export const uprosc = (s: string) =>
  s.toLowerCase().replace(/ł/g, 'l').replace(/ð/g, 'd').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`ʻ]/g, '').replace(/\bsw\b\.?/g, 'swietego').replace(/[^a-z0-9]+/g, ' ').trim()

/** Słowa wpisu: skróty rozwinięte, „U.S.A.” sklejone. */
function slowa(s: string): string[] {
  const t = uprosc(s.replace(/(^|[^\p{L}])((?:\p{L}\.){2,})/gu, (_, p: string, x: string) => p + x.replace(/\./g, '')).replace(/&/g, ' i ')).split(' ').filter(Boolean)
  if (t.length < 2) return t
  return t.map((x, i) => SKROTY[x] ?? (i === 0 ? NA_POCZATKU[x] : undefined) ?? x)
}
interface Forma { t: string[]; /** słowo rodzaju, jeśli było */ r?: string; /** bez słowa rodzaju */ k: string[] }
const forma = (t: string[]): Forma => {
  if (t.length > 1) {
    if (t[0] in RODZAJE) return { t, r: t[0], k: t.slice(1) }
    const o = t[t.length - 1]
    if (o in RODZAJE) return { t, r: o, k: t.slice(0, -1) }
  }
  return { t, k: t }
}
const razem = (t: string[]) => t.join(''), posort = (t: string[]) => t.filter((x) => x !== 'i').sort().join(' ')
const rowne = (a: string[], b: string[]) => razem(a) === razem(b) || posort(a) === posort(b)
/** Dopasowuje skróty kierunków do porównywanej nazwy. */
const rozwin = (t: string[], wzor: string[]) => (t.some((x) => x in KIERUNKI) ? t.map((x) => (x in KIERUNKI && !wzor.includes(x) ? wzor.find((y) => y.startsWith(KIERUNKI[x])) ?? x : x)) : t)

export function odleglosc(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 9 // i tak za daleko na literówkę
  let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp: number[] = []
  for (let i = 1; i <= a.length; i++) {
    const n = [i]
    for (let j = 1; j <= b.length; j++) {
      n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n[j] = Math.min(n[j], pp[j - 2] + 1) // przestawione litery
    }
    pp = p; p = n
  }
  return p[b.length]
}
const pamiec = new WeakMap<Nazwane, Forma[]>()
/** Wszystkie przyjmowane nazwy obiektu. */
function nazwy(o: Nazwane): Forma[] {
  let w = pamiec.get(o)
  if (!w) {
    const dodatkowe = (ALIASY as Record<string, Record<string, string[] | undefined>>)[o.z ?? '']?.[o.n] ?? []
    // „republika” w długiej nazwie państwa to jej część, a nie słowo do pominięcia
    w = [o.n, ...o.a, ...dodatkowe].map((n) => { const f = forma(slowa(n)); return f.r === 'republika' || f.r === 'panstwo' ? { t: f.t, k: f.t } : f })
    pamiec.set(o, w)
  }
  return w
}
const pelna = (w: Forma, o: Nazwane) => nazwy(o).some((v) => rowne(rozwin(w.t, v.t), v.t))
const skrocona = (w: Forma, o: Nazwane) => nazwy(o).some((v) => rowne(rozwin(w.k, v.k), v.k) || rowne(rozwin(w.t, v.k), v.k) || rowne(rozwin(w.k, v.t), v.t))
const zlyRodzaj = (w: Forma, o: Nazwane) => {
  if (!w.r) return false
  const dobre = [...nazwy(o).map((v) => v.r && RODZAJE[v.r]), RODZAJ_WARSTWY[o.z ?? '']].filter(Boolean)
  return dobre.length > 0 && !dobre.includes(RODZAJE[w.r])
}
/** Ile błędnych liter wolno zrobić w nazwie tej długości. */
const prog = (n: number) => (n >= 9 ? 2 : n >= 5 ? 1 : 0)
/** Liczba błędnych liter: [najmniejsza, najmniejsza dla pełnych nazw, najmniejsza spośród dopuszczalnych]. */
function litery(w: Forma, o: Nazwane): [number, number, number] {
  let d = 99, pelne = 99, wolno = 99
  for (const v of nazwy(o)) {
    const t = rozwin(w.t, v.t).join(' '), k = rozwin(w.k, v.k).join(' '), vt = v.t.join(' '), vk = v.k.join(' ')
    const dt = Math.min(odleglosc(t, vt), w.t.length > 1 && w.t.length === v.t.length ? odleglosc(posort(rozwin(w.t, v.t)), posort(v.t)) : 99), x = Math.min(dt, odleglosc(k, vk), odleglosc(t, vk))
    d = Math.min(d, x); pelne = Math.min(pelne, dt)
    if (x <= prog(vk.length) || (vk.length < 5 && krotka(k, vk))) wolno = Math.min(wolno, x)
  }
  return [d, pelne, wolno]
}
/** W nazwach do 4 liter przechodzi tylko podwojona litera i, przy czterech, przestawienie sąsiednich. */
const krotka = (a: string, b: string) => b.length > 2 && a !== b && (a.replace(/(.)\1+/g, '$1') === b.replace(/(.)\1+/g, '$1') || (b.length === 4 && a.length === 4 && odleglosc(a, b) === 1 && [...a].sort().join('') === [...b].sort().join('')))

/** Przy elektrowni liczy się miejsce, a słowa „wodna”, „szczytowo-pompowa” czy „w” są tylko dodatkiem. */
const PRZY_ELEKTROWNI = /^(elektrowni\w*|elektrocieplowni\w*|farma|wodna|cieplna|weglowa|szczytowo|pompowa|szczytowopompowa|jadrowa|atomowa|nuklearna|wiatrowa|morska|zapora|planowana|w|we)$/
/** Przy parku liczy się przymiotnik; inaczej długie „Park Narodowy” dawałoby prawo do dwóch błędnych liter. */
const PRZY_PARKU = /^(park\w*|narodow\w*|pn)$/
const bezDodatkow = (s: string, dodatek: RegExp, tez: string[] = []) => { const t = uprosc(s).split(' '), r = t.filter((x) => !dodatek.test(x) && !(x.length > 3 && tez.some((y) => odleglosc(x, y) < 2))); return r.length ? r.join(' ') : s }

/** Słowo rodzaju z literówką („Przylądk Horn”, „Wypsa Man”) na początku albo na końcu wpisu, zamienione na poprawne. */
function poprawRodzaj(t: string[]): string[] | null {
  if (t.length < 2) return null
  for (const i of [0, t.length - 1]) {
    if (t[i].length < 4 || t[i] in RODZAJE) continue
    const r = Object.keys(RODZAJE).find((x) => x.length >= 5 && odleglosc(t[i], x) <= (x.length >= 9 ? 2 : 1))
    if (r) return t.map((x, j) => (j === i ? r : x))
  }
  return null
}

export function sprawdzNazwe(wpis: string, cel: Nazwane, zestaw: Nazwane[] = []): Wynik {
  const caly = sprawdzJedna(wpis, cel, zestaw), m = /^([^()]+)\(([^()]+)\)\s*$/.exec(wpis)
  if (!m || caly.w === 'ok') return caly
  // „Prąd Zatokowy (Golfsztrom)”: dobra jest jedna z dwóch nazw, a druga nie wskazuje niczego innego
  const czesci = [m[1], m[2]].map((x) => sprawdzJedna(x, cel, zestaw))
  return czesci.some((c) => c.w === 'ok') && !czesci.some((c) => c.w === 'zle' && c.pomylone) ? { w: 'ok' } : caly
}
function sprawdzJedna(wpis: string, cel: Nazwane, zestaw: Nazwane[]): Wynik {
  if (cel.z === 'elektrownie') wpis = bezDodatkow(wpis, PRZY_ELEKTROWNI, ['morska', 'farma', 'wiatrowa', 'wodna', 'jadrowa', 'atomowa', 'weglowa', 'cieplna'])
  if (cel.z === 'parki') wpis = bezDodatkow(wpis, PRZY_PARKU)
  const w = forma(slowa(wpis))
  if (!w.t.length) return { w: 'puste' }
  if (pelna(w, cel)) return { w: 'ok' }
  const inne = zestaw.filter((o) => o.n !== cel.n), innaPelna = inne.find((o) => pelna(w, o))
  if (innaPelna) return { w: 'zle', pomylone: innaPelna.n }
  if (skrocona(w, cel)) {
    if (zlyRodzaj(w, cel)) return { w: 'rodzaj', rodzaj: w.r! }
    return !w.r && inne.some((o) => skrocona(w, o)) ? { w: 'niepelne' } : { w: 'ok' }
  }
  const inna = inne.find((o) => skrocona(w, o))
  if (inna) return { w: 'zle', pomylone: inna.n }
  // część nazwy: „Nysa”, „Korea”, „Trynidad”
  const czesc = (o: Nazwane) => [o.n, ...o.a].some((n) => { const t = slowa(n); return t.length > w.k.length && w.k.every((x) => t.includes(x)) && w.k.some((x) => x.length > 3 && !(x in RODZAJE) && !OGOLNE.test(x)) })
  if (czesc(cel) && !zlyRodzaj(w, cel)) return { w: 'niepelne' }
  // „grenlandzki” zamiast „Wschodniogrenlandzki”: brakuje strony świata
  if (cel.z === 'prady' && w.k.length === 1 && w.k[0].length > 6 && nazwy(cel).some((v) => v.k.some((x) => x.length > w.k[0].length && x.endsWith(w.k[0])))) return { w: 'niepelne' }
  if (cel.z === 'parki' && NIE_PARKI.has(w.t.join(' '))) return { w: 'zle' }
  if (znane.has(w.t.join(' ')) || (w.r && znane.has(w.k.join(' ')))) return { w: 'zle' }

  // literówka tylko w słowie „przylądek” czy „wyspa” nie przekreśla bezbłędnej nazwy, nawet bardzo krótkiej
  const rodzajOk = poprawRodzaj(w.t), r = rodzajOk && sprawdzJedna(rodzajOk.join(' '), cel, zestaw)
  if (r && (r.w !== 'zle' || r.pomylone)) return r.w === 'ok' ? { w: 'literowka' } : r

  const [, dp, d] = litery(w, cel)
  let blizszy: string | undefined, nd = 99, np = 99
  for (const o of inne) { const [x, y] = litery(w, o); if (x < nd || (x === nd && y < np)) { nd = x; np = y; blizszy = o.n } }
  if (d < nd || (d === nd && d < 99 && dp < np)) return zlyRodzaj(w, cel) ? { w: 'rodzaj', rodzaj: w.r! } : { w: 'literowka' }
  return nd <= 1 && razem(w.t).length >= 5 ? { w: 'zle', pomylone: blizszy } : { w: 'zle' }
}
