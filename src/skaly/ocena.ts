/* Ocena uzasadnienia bez internetu i bez czekania.
 *
 * 1. tekst.ts rozbiera odpowiedź na zdania, zaznacza przeczenia i pomija to, co dotyczy innych skał.
 * 2. Kryteria (dane.ts) mówią, za co jest punkt.
 * 3. Fakty (fakty.ts) mówią, co o skale jest nieprawdą.
 *
 * Wzorzec to początki słów, które muszą paść blisko siebie w jednym zdaniu, np. "ziarn|krysztal widoczn|widac".
 *   a|b   dowolne z nich           !a    słowo zaprzeczone ("bez warstw", "nie reaguje")
 *   =a    dokładnie to słowo       a_b   słowa jedno po drugim ("=na_powierzchn")
 *   @     na początku wzorca: wszystkie słowa w tym samym członie zdania
 *   ~     na początku wzorca: słowa tuż obok siebie (najwyżej dwa inne pomiędzy)
 *   #tw   podana liczbą twardość się zgadza       #mm   podana wielkość ziaren się zgadza */
import type { Skala, Tryb } from './dane.ts'
import { BARWY, CZESCI, FAKTY, KIERUNKI, OKRUCHY, PEWNE_BARWY, TWARDOSC, ZLE_BARWY } from './fakty.ts'
import { liczba, poprawiacz, rozbierz, type Slowo } from './tekst.ts'

export interface Kryterium { t: string; wz: string[] }
export interface Ocena {
  /** czy kolejne kryteria są spełnione */
  jest: boolean[]
  /** stwierdzenia niezgodne z prawdą */
  bledy: string[]
}
/** Najdalsza odległość słów z jednego wzorca. */
const OKNO = 11

const rdzenie = (wz: string[]) => wz.flatMap((w) => w.split(/[ |_]/)).map((r) => r.replace(/^[@~!]+/, '')).filter((r) => r && r !== '=' && r[0] !== '#')
/** Słowa z geologii, które nic nie wnoszą, ale nie wolno ich brać za literówki. */
const OBOJETNE = 'moren pienin mieksz twardsz czarnoziem kontynent geolog plyty skorupa szesc krawedz objetosc surowiec energetyk budowlan rzezb pomnik posadzk nagrob kopaln koparek kopal odkryw parkiet kostium elewacj'.split(' ')
const doSlownika: string[] = OBOJETNE.concat(FAKTY.flatMap((x) => rdzenie([...x.tak, ...x.nie, ...x.chyba])))
let popraw: ((s: string) => string) | null = null
/** Dokłada słowa z kryteriów do słownika, według którego poprawiane są literówki. */
export function znaneSlowa(k: Kryterium[]) { doSlownika.push(...k.flatMap((x) => rdzenie(x.wz))); popraw = null }

export const poprawka = () => { if (!popraw) throw new Error('najpierw zaimportuj slownik.ts'); return popraw }
/** Wywołuje ją slownik.ts, wczytywany razem z ekranem skał: lista jest za duża, żeby ładować ją od razu na starcie. */
export const ustawZwykle = (zwykle: string[]) => { popraw = nowaPoprawka(zwykle) }
/** `zwykle`: słowa, których nie wolno „poprawiać” na słowa o skałach. */
export const nowaPoprawka = (zwykle: string[]) => poprawiacz(doSlownika, new Set(zwykle))

type Liczby = Record<'tw' | 'mm' | 'ki', 'ok' | 'zle' | null>
function slowo(x: Slowo, r: string) {
  const neg = r[0] === '!', s = neg ? r.slice(1) : r
  return x.nie === neg && (s[0] === '=' ? x.s === s.slice(1) : x.s.startsWith(s))
}
/** Miejsca w zdaniu, w których pasuje jedna z możliwości grupy. */
function miejsca(z: Slowo[], grupa: string, l: Liczby): [number, number][] {
  const w: [number, number][] = []
  for (const r of grupa.split('|')) {
    if (r[0] === '#') { if (l[r.slice(1) as keyof Liczby] === 'ok') w.push([0, z.length - 1]); continue }
    const cz = r.split('_')
    for (let i = 0; i < z.length; i++) if (cz.every((c, j) => z[i + j] && slowo(z[i + j], c))) w.push([i, i + cz.length - 1])
  }
  return w
}
const BEZ_LICZB: Liczby = { tw: null, mm: null, ki: null }
/** Zwraca zakres słów pasujących do wzorca albo null. */
function znajdz(z: Slowo[], wzorzec: string, l = BEZ_LICZB): [number, number] | null {
  const razem = wzorzec[0] === '@' || wzorzec[0] === '~', okno = wzorzec[0] === '~' ? 3 : OKNO, g = (razem ? wzorzec.slice(1) : wzorzec).split(' ').map((x) => miejsca(z, x, l))
  if (g.some((x) => !x.length)) return null
  const szukaj = (i: number, od: number, k: number): [number, number] | null => {
    if (i === g.length) return [od, k]
    for (const [a, b] of g[i]) { const x = Math.min(od, a), y = Math.max(k, b); if ((y - x <= okno || (a === 0 && b === z.length - 1)) && (!razem || z[x].c === z[y].c)) { const r = szukaj(i + 1, x, y); if (r) return r } }
    return null
  }
  for (const [a, b] of g[0]) { const r = szukaj(1, a, b); if (r) return r }
  return null
}
const pierwszy = (z: Slowo[], wz: string[], l?: Liczby) => { for (const w of wz) { const r = znajdz(z, w, l); if (r) return r } return null }

const cytat = (t: string, z: Slowo[], [a, b]: [number, number]) => {
  // przeczenie stojące tuż przed pasującym słowem należy do cytatu
  while (a > 0 && z[a].nie && a > b - 6 && !/^(i|a|ale|oraz)$/.test(z[a - 1].s) && (z[a - 1].nie || /^(nie|bez|brak|ani|zadnych)$/.test(z[a - 1].s))) a--
  return t.slice(z[a].od, z[b].do).replace(/\s+/g, ' ')
}

/** Liczby: twardość w skali Mohsa, wielkość ziaren, kierunki łupliwości. */
function zliczb(z: Slowo[], s: Skala, dodaj: (m: string, g: [number, number]) => void): Liczby {
  const w: Liczby = { tw: null, mm: null, ki: null }
  const twardosc = TWARDOSC[s.id] ?? (s.tw ? [s.tw, s.tw] : null), zlaTwardosc = () => { const o = s.opis.find(([q]) => q === 'Twardość')?.[1]; return o && /\d/.test(o) ? `Twardość: ${o}.` : 'To nie jest twardość tej skały.' }
  const num = z.map((x) => liczba(x.s))
  z.forEach((x, i) => {
    const por = /^tw([<>])(\d+)$/.exec(x.s)
    if (por && twardosc && !x.nie) { // „twardszy od apatytu”
      const p = Number(por[2]), ok = por[1] === '>' ? twardosc[1] > p : twardosc[0] < p
      if (!ok) { w.tw = 'zle'; dodaj(zlaTwardosc(), [Math.max(0, i - 2), i]) } else if (Math.abs(p - twardosc[0]) <= 1) w.tw ??= 'ok'
      return
    }
    const n = num[i]
    if (n === null || x.nie) return
    if (num[i - 1] !== null && num[i - 1] !== undefined) return // druga liczba zakresu
    const m = num[i + 1] ?? (/^(do|a|lub)$/.test(z[i + 1]?.s ?? '') ? num[i + 2] : null) ?? null, k = m === null ? i : num[i + 1] !== null && num[i + 1] !== undefined ? i + 1 : i + 2
    const obok = z.slice(Math.max(0, i - 5), k + 5).map((y) => y.s), przed = z.slice(Math.max(0, i - 3), i).map((y) => y.s).join(' '), po = z[k + 1]?.s ?? ''
    const mniej = /ponizej|mniejsz|mniej|=?do$|drobniejsz|maks/.test(przed), wiecej = /ponad|powyzej|wieksz|wiecej|min$|co najmniej|grubsz/.test(przed)
    if (/^kierun|^plaszczyzn|^stron/.test(po) || /^kierun|^plaszczyzn/.test(z[k + 2]?.s ?? '')) {
      const p = KIERUNKI[s.id]
      if (p && n === p) w.ki ??= 'ok'
      else if (p) { w.ki = 'zle'; dodaj(p === 1 ? `${s.n} ma łupliwość w jednym kierunku.` : `${s.n} ma łupliwość w ${p === 2 ? 'dwóch' : 'trzech'} kierunkach.`, [i, k + 1]) }
    } else if (po === 'mm' || po === 'cm') {
      const o = OKRUCHY[s.id]
      if (!o) return
      const j = po === 'cm' ? 10 : 1, [a, b] = (mniej ? [0, m ?? n] : wiecej ? [n, 1e6] : m !== null ? [n, m] : [n, n]).map((y) => y * j)
      const czesc = Math.min(b, o[1]) - Math.max(a, o[0]), ok = m === null && !mniej && !wiecej ? a >= o[0] && a <= o[1] : czesc > 0
      if (ok) w.mm ??= 'ok'
      else { w.mm = 'zle'; dodaj(s.id === 'zwir' || s.id === 'zlepieniec' ? 'Okruchy tej skały są większe niż 2 mm.' : s.id === 'ilowiec' ? 'Ziarna iłowca są mniejsze niż 0,01 mm.' : 'Ziarna tej skały są mniejsze niż 2 mm.', [i, k + 1]) }
    } else if (obok.some((y) => /^(tward|mohs|skali$|skala$)/.test(y)) && n <= 10 && !/^(minerал|cech|rodzaj)/.test(po)) {
      const tw = twardosc
      if (!tw) return
      const [a, b] = mniej ? [0, n] : wiecej ? [n, 10] : [n, m ?? n]
      if (a <= tw[1] + 0.5 && b >= tw[0] - 0.5 && !(mniej && n <= tw[0]) && !(wiecej && n >= tw[1])) w.tw ??= 'ok'
      else { w.tw = 'zle'; dodaj(zlaTwardosc(), [Math.max(0, i - 1), k]) }
    }
  })
  return w
}

/** Barwa przypisana całej skale, a nie jej składnikowi. */
function barwy(z: Slowo[], s: Skala, dodaj: (m: string, g: [number, number]) => void) {
  const zle = (ZLE_BARWY[s.id] ?? '').split(' '), pewne = (PEWNE_BARWY[s.id] ?? '').split(' '), o = s.opis.find(([q]) => q === 'Barwa')?.[1]
  if (!o) return
  z.forEach((x, i) => {
    if (x.by || /niejsz|awo$/.test(x.s) || /^(ciemno|bialo|czarno|szaro)$/.test(x.s)) return
    const jasno = x.s === 'jasno'
    if (jasno && z[i + 1]?.od !== x.od) return // „jasnoszara” to jedno słowo, zapisane tu jako dwa
    // „siedzi w czarnym bazalcie”, „w ciemnej skale”: barwa otoczenia
    if (/^(w|we)$/.test(z[i - 1]?.s ?? '') && /^(skal|bazal|granit|gnejs|marmur|wapien)/.test(z[i + 1]?.s ?? '')) return
    const slowoBarwy = z.slice(Math.max(0, i - 3), i + 3).some((y) => /^(barw|kolor|odcien)/.test(y.s))
    // „rysa nie jest złota, tylko czarna”: mowa o rysie
    if (!slowoBarwy && z.slice(0, i).some((y) => /^rys[aeyi]$/.test(y.s)) && !z.slice(z.findIndex((y) => /^rys[aeyi]$/.test(y.s)), i).some((y) => /^(barw|kolor)/.test(y.s))) return
    if (/^rud/.test(x.s) && /^now/.test(z[i - 1]?.s ?? '')) return // Nowa Ruda
    const zaBarwa = /^(barw|kolor)/.test(z[i - 1]?.s ?? '')
    const jako = /(y|a|i|ego|ej|ym)$/.test(x.s) && !/(ymi|imi|ych)$/.test(x.s)
    if (!jako && !slowoBarwy && !jasno) return
    if ([z[i - 2], z[i - 1], z[i + 1], z[i + 2]].some((y) => y && (!zaBarwa || y.c === x.c) && CZESCI.test(y.s) && !(s.g === 'mineral' && /^mineral|^krysztal/.test(y.s)) && !new RegExp('^' + s.id.slice(0, 5)).test(y.s))) return
    const b = BARWY.find(([, r]) => r.test(x.s))?.[0]
    if (b && (x.nie ? pewne : zle).includes(b)) dodaj(`Barwa: ${o}.`, [i, i])
  })
}

const PODSTAWA: Record<string, string> = { 'wegiel-kamienny': 'wegiel', 'wegiel-brunatny': 'wegiel' }
/** Skały, które powstają z innych skał: wtedy nazwa innej skały to część odpowiedzi. */
const Z_INNYCH = new Set(['zlepieniec', 'piaskowiec', 'ilowiec', 'dolomit', 'wapien', 'kreda', 'glina', 'zwir', 'piasek', 'less'])

export function ocen(tekst: string, s: Skala, tryb: Tryb): Ocena {
  const gen = tryb === 'geneza', kryteria = gen ? s.gen : s.cechy
  const zdania = rozbierz(tekst, new Set([PODSTAWA[s.id] ?? s.id, s.id, ...(/^(musk|biot)/.test(s.id) ? ['mika'] : [])]), poprawka(), gen && (s.g === 'przeobrazona' || Z_INNYCH.has(s.id)))
  const jest = kryteria.map(() => false), bledy = new Map<string, string>(), wlasna = PODSTAWA[s.id] ?? s.id
  for (const z of zdania) {
    const dodaj = (m: string, g: [number, number]) => { if (!bledy.has(m)) bledy.set(m, cytat(tekst, z, g)) }
    const l = zliczb(z, s, dodaj)
    // zła liczba („twardość 3” przy kwarcu) zabiera punkt za tę cechę
    kryteria.forEach((k, i) => { if (!k.wz.some((y) => y[0] === '#' && l[y.slice(1) as keyof Liczby] === 'zle')) jest[i] ||= !!pierwszy(z, k.wz, l) })
    if (!gen) barwy(z, s, dodaj)
    // „z marmuru powstał wapień”: odwrócona kolejność
    if (gen && (s.g === 'przeobrazona' || s.id === 'dolomit')) z.forEach((x, i) => { if (/^(z|ze)$/.test(x.s) && z[i + 1]?.s.startsWith(wlasna) && !x.nie) dodaj(`${s.n} jest tu wynikiem, a nie skałą wyjściową.`, [i, i + 1]) })
    for (const x of FAKTY) {
      if (x.gdzie !== 'oba' && (x.gdzie === 'gen') !== gen) continue
      const zle = x.falsz.has(s.id) ? pierwszy(z, x.tak) : x.prawda.has(s.id) && x.mNie ? pierwszy(z, x.nie) : null
      if (!zle || pierwszy(z, x.chyba) || z.slice(zle[0], zle[1] + 1).some((y) => y.by)) continue
      const m = (x.falsz.has(s.id) ? x.mTak : x.mNie).split('//')
      dodaj((s.g === 'mineral' && m[1] ? m[1] : m[0]).replace('{N}', s.n), zle)
    }
  }
  return { jest, bledy: [...bledy].slice(0, 4).map(([m, c]) => `„${c}”: ${m}`) }
}
