import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { plik } from '../dane/kryteria.ts'
import { sprawdzNazwe } from '../src/nauka/nazwy.ts'
import { SKALY, poId } from '../src/skaly/dane.ts'
import { ocenUzasadnienie } from '../src/skaly/ocena.ts'

const cechy = (id: string, t: string) => { const s = poId.get(id)!; return ocenUzasadnienie(t, s.cechy, s.bledy, 2) }
const gen = (id: string, t: string) => { const s = poId.get(id)!; return ocenUzasadnienie(t, s.gen, s.genBledy, 2) }

describe('wzory odpowiedzi', () => {
  it.each(SKALY.map((s) => [s.id, s] as const))('%s: wzór zalicza się bez błędów', (_, s) => {
    const o = ocenUzasadnienie(s.wz, s.cechy, s.bledy, 2); expect(o.bledy).toEqual([]); expect(o.zaliczone, JSON.stringify(o)).toBe(true)
    if (s.gen.length) { const p = ocenUzasadnienie(s.genWz, s.gen, s.genBledy, s.gen.length); expect(p.bledy).toEqual([]); expect(p.jest.filter(Boolean).length, s.genWz + JSON.stringify(p.jest)).toBe(s.gen.length) }
  })
})
describe('uzasadnienia pisane po ludzku', () => {
  it.each([
    ['granit', 'widać gołym okiem duże kryształy, są porozrzucane bezładnie', true], ['granit', 'ma strukturę jawnokrystaliczną i składa się z kwarcu, skalenia i miki', true], ['granit', 'jest jawnokrystaliczna, nie ma warstw', true],
    ['granit', 'jest twardy i ładny', false], ['granit', 'to granit', false], ['granit', 'struktura skrytokrystaliczna, ziarna bezładne, kwarc i skaleń', false], ['granit', 'ma warstwową budowę i widoczne ziarna kwarcu i skaleni', false],
    ['bazalt', 'czarna skala, nie widac krysztalow golym okiem', true], ['bazalt', 'ciemny kolor i cios słupowy', true], ['bazalt', 'jasna z dużymi kryształami', false],
    ['gnejs', 'minerały ułożone są w smugi, widoczne kryształy', true], ['gnejs', 'ziarna ułożone bezładnie, widoczne kryształy kwarcu', false], ['wapien', 'reaguje z kwasem solnym i ma muszle', true], ['wapien', 'nie burzy się z kwasem, jasny', false],
    ['kwarc', 'twardość 7, nie reaguje z kwasem solnym', true], ['kwarc', 'burzy się z kwasem, twardość 7', false], ['piaskowiec', 'sklejone ziarna piasku', true], ['piasek', 'luźne ziarna kwarcu', true], ['zlepieniec', 'otoczaki zlepione spoiwem', true],
    ['wegiel-brunatny', 'brązowy, matowy, widać drewno', true], ['gips', 'można zarysować paznokciem, nie reaguje na HCl', true], ['kalcyt', 'burzy sie z HCl, twardosc 3', true], ['pumeks', 'lekki i porowaty', true],
    ['granit', 'jawnokrystalicza struktura i bezladnie ulozone krysztaly', true], ['lupek', 'błyszczy się i dzieli na cienkie płytki', true], ['glina', 'niewysortowany materiał, wymieszane z głazami', true],
  ])('%s: %s → %s', (id, t, ok) => expect(cechy(id, t).zaliczone, JSON.stringify(cechy(id, t))).toBe(ok))
  it.each([
    ['granit', 'Magma zastygała powoli pod powierzchnią ziemi.', true], ['granit', 'powolne krzepnięcie magmy w głębi skorupy ziemskiej', true], ['granit', 'z lawy, która szybko zastygła na powierzchni', false], ['granit', 'z magmy', false],
    ['bazalt', 'Szybkie zastyganie lawy na powierzchni', true], ['bazalt', 'magma stygła powoli głęboko pod ziemią', false], ['marmur', 'przeobrażenie wapienia pod wpływem wysokiej temperatury', true], ['marmur', 'powstaje z granitu', false],
    ['wegiel-kamienny', 'Szczątki roślin rozkładały się bez dostępu tlenu pod dużym ciśnieniem', true], ['less', 'Nawiany przez wiatr na przedpolu lądolodu', true], ['less', 'naniesiony przez rzekę', false], ['sol', 'odparowanie wody morskiej i wytrącanie się soli', true],
    ['zlepieniec', 'cementacja żwiru', true], ['gnejs', 'metamorfizm granitu', true],
  ])('powstanie, %s: %s → %s', (id, t, ok) => expect(gen(id, t).zaliczone, JSON.stringify(gen(id, t))).toBe(ok))
  it('pusty tekst nic nie zalicza', () => { for (const s of SKALY) expect(ocenUzasadnienie('  ', s.cechy, s.bledy, 1).zaliczone).toBe(false) })
  it('wzór innej skały zwykle nie przechodzi', () => {
    let przeszlo = 0, razem = 0
    for (const a of SKALY) for (const b of SKALY) if (a.g !== b.g) { razem++; if (ocenUzasadnienie(b.wz, a.cechy, a.bledy, 2).zaliczone) przeszlo++ }
    expect(przeszlo / razem).toBeLessThan(0.08)
  })
})
it('nazwy skał nie wchodzą sobie w drogę', () => {
  const zle: string[] = []
  for (const a of SKALY) for (const v of [a.n, ...a.a]) for (const b of SKALY) { const w = sprawdzNazwe(v, b, SKALY).w; if ((a === b) !== (w === 'ok')) if (a === b || w !== 'zle') zle.push(`${v}/${b.n}: ${w}`) }
  expect(zle).toEqual([])
})
it('lista kryteriów dla AI jest aktualna (npm run kryteria)', () => { expect(readFileSync('api/_kryteria.js', 'utf8')).toBe(plik()) })
