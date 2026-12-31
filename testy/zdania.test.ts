import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { POTRZEBA, SKALY, poId } from '../src/skaly/dane.ts'
import '../src/skaly/slownik.ts'
import { ocen } from '../src/skaly/ocena.ts'

/* 1358 odpowiedzi napisanych bez wglądu w skrypt oceniający, razem z oceną, jaką powinny dostać:
 * [skała, zadanie, tekst, spełnione kryteria, kryteria do uznania, czy jest błąd rzeczowy (null: nie wiadomo)] */
const ZDANIA: [string, 'cechy' | 'gen', string, number[], number[], boolean | null][] = JSON.parse(readFileSync('testy/zdania.json', 'utf8'))

it('ocenia odpowiedzi uczniów tak jak człowiek', () => {
  let werdykty = 0, zgodne = 0, bledy = 0, wykryte = 0, bez = 0, falszywe = 0
  for (const [id, pole, tekst, tak, moze, blad] of ZDANIA) {
    const o = ocen(tekst, poId.get(id)!, pole === 'gen' ? 'geneza' : 'cechy'), jestBlad = o.bledy.length > 0
    if (blad === true) { bledy++; wykryte += +jestBlad } else if (blad === false) { bez++; falszywe += +jestBlad }
    const min = tak.length >= POTRZEBA, max = tak.length + moze.length >= POTRZEBA
    if (blad !== null && min === max) { werdykty++; zgodne += +((min && !blad) === (!jestBlad && o.jest.filter(Boolean).length >= POTRZEBA)) }
  }
  expect(zgodne / werdykty, 'zgodny werdykt').toBeGreaterThan(0.985)
  expect(wykryte / bledy, 'wykryte błędy').toBeGreaterThan(0.98)
  expect(falszywe / bez, 'fałszywe alarmy').toBeLessThan(0.005)
})
it('nie uznaje za błąd niczego, co sama aplikacja podaje o skale', () => {
  const zle: string[] = []
  for (const s of SKALY) {
    for (const [tryb, kr] of [['cechy', s.cechy], ['geneza', s.gen]] as const) kr.forEach((k, i) => { const o = ocen(k.t, s, tryb); if (o.bledy.length || !o.jest[i]) zle.push(`${s.id}: ${k.t} ${o.bledy.join(' ')}`) })
    for (const [k, v] of s.opis) { const o = ocen(k === 'Barwa' || k === 'Twardość' || k === 'Rysa' ? `${k} ${v}` : v, s, 'cechy'); if (o.bledy.length) zle.push(`${s.id}: ${v} ${o.bledy.join(' ')}`) }
  }
  expect(zle).toEqual([])
})
