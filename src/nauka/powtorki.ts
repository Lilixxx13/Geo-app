/* Powtórki rozłożone w czasie: po każdej dobrej odpowiedzi (najwyżej raz dziennie) rzecz wraca coraz później. */
export const MATURA = '2027-05-14'
export const ODSTEPY = [0, 1, 3, 7, 16, 35, 70]
/** Od tego poziomu rzecz liczy się jako umiana: trzy dobre odpowiedzi w trzech różnych terminach. */
export const UMIE = 3

export interface Wpis {
  /** poziom 0–6 */ l: number
  /** numer dnia, w którym rzecz wraca */ d: number
  /** dobre odpowiedzi */ o: number
  /** złe odpowiedzi */ z: number
  /** czas ostatniej zmiany (ms) */ t: number
}

export function numerDnia(d: Date = new Date()): number { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) }
export const dzienMatury = (() => { const [r, m, d] = MATURA.split('-').map(Number); return Math.round(Date.UTC(r, m - 1, d) / 864e5) })()

export function poOdpowiedzi(w: Wpis | undefined, dobrze: boolean, dzis = numerDnia(), teraz = Date.now()): Wpis {
  const s = w ?? { l: 0, d: dzis, o: 0, z: 0, t: 0 }
  if (!dobrze) return { ...s, l: s.l >= 4 ? 1 : 0, d: dzis, z: s.z + 1, t: teraz }
  if (w && s.d > dzis) return { ...s, o: s.o + 1, t: teraz } // ćwiczenie przed terminem nie przesuwa powtórki
  const l = Math.min(ODSTEPY.length - 1, s.l + 1)
  let d = dzis + ODSTEPY[l]
  const ostatnia = dzienMatury - 2 // ostatnie powtórki na dwa dni przed maturą
  if (dzis < ostatnia && d > ostatnia) d = ostatnia
  return { l, d, o: s.o + 1, z: s.z, t: teraz }
}
export const doPowtorki = (w: Wpis | undefined, dzis = numerDnia()) => !!w && w.d <= dzis

/** Po ilu pytaniach wraca pomyłka w tej samej rundzie: przy kolejnych coraz później, żeby kilka trudnych rzeczy nie zasłoniło reszty. */
export const poIlu = (bledy: number) => [3, 3, 7, 15][Math.min(3, bledy)]
/** Przesuwa pytanie w kolejce: dobre znika, złe wraca po chwili. `bledy` liczy pomyłki w tej rundzie. */
export function popraw(kolejka: string[], id: string, ok: boolean, bledy: Record<string, number>): string[] {
  const w = kolejka.filter((x) => x !== id)
  if (!ok) { bledy[id] = (bledy[id] ?? 0) + 1; w.splice(poIlu(bledy[id]), 0, id) }
  return w
}

function potasuj<T>(a: T[], los = Math.random): T[] {
  const w = [...a]
  for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [w[i], w[j]] = [w[j], w[i]] }
  return w
}
/** Kolejność pytań: najpierw zaległe, potem nowe, na końcu te, które mają wrócić później. */
export function ulozKolejke(ids: string[], stan: Record<string, Wpis>, dzis = numerDnia(), los = Math.random): string[] {
  const zal: string[] = [], nowe: string[] = [], reszta: string[] = []
  for (const id of ids) (!stan[id] ? nowe : doPowtorki(stan[id], dzis) ? zal : reszta).push(id)
  return [...potasuj(zal, los), ...potasuj(nowe, los), ...potasuj(reszta, los)]
}
export function odmiana(n: number, jedna: string, dwie: string, piec: string) {
  const a = Math.abs(n), j = a % 10, d = a % 100
  return `${n} ${a === 1 ? jedna : j >= 2 && j <= 4 && !(d >= 12 && d <= 14) ? dwie : piec}`
}
export function kiedyWroci(w: Wpis, dzis = numerDnia()) {
  const n = w.d - dzis
  if (w.d > dzienMatury && dzis <= dzienMatury) return 'Przed maturą już nie musi wracać.'
  return n <= 0 ? 'Wróci jeszcze dziś.' : n === 1 ? 'Wróci jutro.' : `Wróci za ${odmiana(n, 'dzień', 'dni', 'dni')}.`
}
