/* Ocena uzasadnienia bez internetu i bez czekania.
 *
 * Kryterium ma wzorce. Wzorzec to początki słów, które muszą paść w jednym zdaniu, np. "ziarn|krysztal widoczn|widac".
 *   a|b   dowolne z nich        !a   słowo zaprzeczone ("bez warstw", "nie reaguje")        =a   dokładnie to słowo
 * Ogonki, wielkość liter i pojedyncza literówka w dłuższym słowie nie przeszkadzają. */
import { odleglosc, uprosc } from '../nauka/nazwy.ts'

export interface Kryterium { t: string; wz: string[] }
export interface Ocena {
  /** czy kolejne kryteria są spełnione */
  jest: boolean[]
  /** stwierdzenia niezgodne z prawdą */
  bledy: string[]
  zaliczone: boolean
}
interface Slowo { s: string; nie: boolean; moze: boolean }

const PRZECZENIE = new Set(['nie', 'bez', 'brak', 'braku', 'brakuje', 'ani', 'zaden', 'zadnych', 'zadnej', 'niewidoczne', 'niewidoczna', 'pozbawiony', 'pozbawiona'])
const PRZERWA = new Set(['ale', 'lecz', 'natomiast', 'tylko', 'jednak', 'a', 'za', 'bo', 'poniewaz', 'gdyz', 'wiec', 'dlatego', 'czyli', 'ktory', 'ktora', 'ktore'])

function zdania(t: string): Slowo[][] {
  return t.toLowerCase().replace(/(\d)[.,](\d)/g, '$1p$2').split(/[.;!?\n]+/).map((z) => {
    const w: Slowo[] = []
    let odNie = 99, bylo = false
    for (const czesc of z.split(/([,:()–—]|\s-\s)/)) {
      if (/^([,:()–—]|\s-\s)$/.test(czesc)) { odNie = 99; continue }
      const s = uprosc(czesc).split(' ').filter(Boolean)
      s.forEach((x, i) => {
        if (PRZECZENIE.has(x) && !(x === 'nie' && s[i + 1] === 'tylko')) { odNie = 0; bylo = true; w.push({ s: x, nie: false, moze: true }); return }
        if (PRZERWA.has(x)) { odNie = 99; bylo = false }
        odNie++
        w.push({ s: x, nie: odNie <= 4, moze: bylo })
      })
    }
    return w
  }).filter((z) => z.length)
}
function pasuje(slowo: string, rdzen: string) {
  if (rdzen.startsWith('=')) return slowo === rdzen.slice(1)
  if (slowo.startsWith(rdzen)) return true
  if (rdzen.length < 6 || slowo.length < rdzen.length - 1) return false
  return [-1, 0, 1].some((d) => odleglosc(slowo.slice(0, rdzen.length + d), rdzen) <= 1)
}
function wZdaniu(z: Slowo[], wzorzec: string, lagodnie: boolean) {
  return wzorzec.split(' ').every((grupa) => grupa.split('|').some((r) => {
    const neg = r.startsWith('!'), rdzen = neg ? r.slice(1) : r
    return z.some((s) => pasuje(s.s, rdzen) && (neg ? s.nie : !(lagodnie ? s.moze : s.nie)))
  }))
}
export function ocenUzasadnienie(tekst: string, kryteria: Kryterium[], bledy: Kryterium[], potrzeba: number): Ocena {
  const z = zdania(tekst)
  const jest = kryteria.map((k) => k.wz.some((w) => z.some((s) => wZdaniu(s, w, false))))
  const zle = bledy.filter((b) => b.wz.some((w) => z.some((s) => wZdaniu(s, w, true)))).map((b) => b.t)
  return { jest, bledy: zle, zaliczone: !zle.length && jest.filter(Boolean).length >= potrzeba }
}
