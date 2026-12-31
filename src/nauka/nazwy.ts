/* Sprawdzanie wpisanej nazwy: bez wielkości liter i ogonków, z tolerancją literówki. */
export interface Nazwane { n: string; a: string[] }
export type Wynik =
  | { w: 'puste' }
  | { w: 'ok' }
  | { w: 'literowka' }
  /** wpis pasuje do kilku rzeczy z zestawu, np. „śląska” do niziny i wyżyny */
  | { w: 'niepelne' }
  /** `pomylone` to inny obiekt z tego samego zestawu, którego nazwę wpisano */
  | { w: 'zle'; pomylone?: string }

const INNE: Record<string, string[]> = {
  'stany zjednoczone': ['usa', 'ameryka', 'stany zjednoczone ameryki'], 'wielka brytania': ['zjednoczone krolestwo', 'uk', 'anglia'], chiny: ['chrl', 'chinska republika ludowa'],
  'demokratyczna republika konga': ['kongo kinszasa', 'dr konga', 'drk', 'demokratyczna republika kongo'], kongo: ['kongo brazzaville', 'republika konga'],
  'macedonia polnocna': ['macedonia'], czechy: ['republika czeska'], 'bosnia i hercegowina': ['bosnia'], watykan: ['stolica apostolska', 'panstwo watykanskie'],
  'zjednoczone emiraty arabskie': ['zea', 'emiraty arabskie'], 'republika poludniowej afryki': ['rpa', 'poludniowa afryka'], mjanma: ['birma'], eswatini: ['suazi'],
  'wybrzeze kosci sloniowej': ['cote divoire', 'wks'], holandia: ['niderlandy'], 'republika zielonego przyladka': ['cabo verde', 'wyspy zielonego przyladka'],
  'wyspy swietego tomasza i ksiazeca': ['sao tome i principe'], bialorus: ['bielarus'], 'timor wschodni': ['timor leste'],
  'nysa luzycka': [], 'nysa klodzka': [], tatry: ['tatry polskie'],
}
const RODZAJ = /^(gory|rzeka|jezioro|wyspa|wyspy|wyzyna|nizina|morze|zatoka|ciesnina|polwysep|kanal|przyladek|kotlina|pustynia|row|wojewodztwo|woj|republika|panstwo|miasto|masyw|plaskowyz|pasmo)\s+(?=\S)/

export const uprosc = (s: string) =>
  s.toLowerCase().replace(/ł/g, 'l').replace(/ð/g, 'd').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`ʻ]/g, '').replace(/\bsw\b\.?/g, 'swietego').replace(/[^a-z0-9]+/g, ' ').trim()
const bezRodzaju = (s: string) => uprosc(s).replace(RODZAJ, '')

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
const pamiec = new WeakMap<Nazwane, string[]>()
function warianty(o: Nazwane) {
  const z = pamiec.get(o)
  if (z) return z
  const w = new Set<string>()
  for (const n of [o.n, ...o.a, ...(INNE[uprosc(o.n)] ?? [])]) { w.add(uprosc(n)); w.add(bezRodzaju(n)) }
  const l = [...w]
  pamiec.set(o, l)
  return l
}
/** Najmniejsza liczba błędnych liter względem dowolnego wariantu, liczona osobno dla formy pełnej i skróconej. */
const naj = (wpis: string[], war: string[]) => Math.min(...war.flatMap((v) => wpis.map((w) => odleglosc(w, v))))

export function sprawdzNazwe(wpis: string, cel: Nazwane, zestaw: Nazwane[] = []): Wynik {
  const w = [...new Set([uprosc(wpis), bezRodzaju(wpis)])]
  if (!w[0]) return { w: 'puste' }
  const dobre = warianty(cel)
  const inne = zestaw.filter((o) => o.n !== cel.n), pelne = (o: Nazwane) => [o.n, ...o.a].some((n) => uprosc(n) === w[0])
  if (pelne(cel)) return { w: 'ok' }
  const pelna = inne.find(pelne)
  if (pelna) return { w: 'zle', pomylone: pelna.n }
  if (w.some((x) => dobre.includes(x))) return w.length === 1 && inne.some((o) => warianty(o).includes(w[0])) ? { w: 'niepelne' } : { w: 'ok' }
  const dokladnie = inne.find((o) => { const v = warianty(o); return w.some((x) => v.includes(x)) })
  if (dokladnie) return { w: 'zle', pomylone: dokladnie.n }
  const d = naj(w, dobre), dl = bezRodzaju(cel.n).length, prog = dl >= 9 ? 2 : dl >= 5 ? 1 : 0
  let blizszy: string | undefined, nd = Infinity
  for (const o of inne) { const x = naj(w, warianty(o)); if (x < nd) { nd = x; blizszy = o.n } }
  if (d <= prog && d < nd) return { w: 'literowka' }
  return nd <= 1 && w[0].length >= 5 ? { w: 'zle', pomylone: blizszy } : { w: 'zle' }
}
