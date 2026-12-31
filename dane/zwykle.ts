/* Tworzy src/skaly/zwykle.json: zwykłe polskie słowa, które program bez tej listy uznałby za literówkę w słowie o skałach
 * (np. „spokój” za „opoka”). Uruchom po zmianie kryteriów albo słownictwa:
 *   node dane/zwykle.ts pl_full.txt
 * Plik pl_full.txt (lista frekwencyjna, 2018/pl) jest w repozytorium github.com/hermitdave/FrequencyWords; treść na licencji CC BY-SA 4.0. */
import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { uprosc } from '../src/nauka/nazwy.ts'
import '../src/skaly/dane.ts'
import { nowaPoprawka } from '../src/skaly/ocena.ts'

/** Słowo musi wystąpić na liście co najmniej tyle razy; rzadsze to w większości literówki. */
const PROG = 15, WATKI = 4
/** Potrzebne w geografii, a za rzadkie w napisach filmowych. */
const DODATKOWE = ['stalaktyty', 'stalaktytow', 'stalagmity', 'wypolerowaniu']

if (isMainThread) {
  const slowa = new Set(DODATKOWE)
  for (const l of readFileSync(process.argv[2], 'utf8').split('\n')) {
    const i = l.indexOf(' ')
    if (i < 5) continue
    if (+l.slice(i + 1) < PROG) break
    const s = uprosc(l.slice(0, i))
    if (!s.includes(' ') && s.length >= 5 && s.length <= 16) slowa.add(s)
  }
  const lista = [...slowa]
  const czesci = await Promise.all(Array.from({ length: WATKI }, (_, w) => new Promise<string[]>((ok, zle) => {
    new Worker(new URL(import.meta.url), { workerData: lista.filter((_, i) => i % WATKI === w) }).on('message', ok).on('error', zle)
  })))
  const wynik = czesci.flat().sort()
  writeFileSync(new URL('../src/skaly/zwykle.json', import.meta.url), JSON.stringify(wynik.join(' ')) + '\n')
  console.log(`Sprawdzone słowa: ${lista.length}, na liście: ${wynik.length}`)
} else {
  const p = nowaPoprawka([])
  parentPort!.postMessage((workerData as string[]).filter((s) => p(s) !== s))
}
