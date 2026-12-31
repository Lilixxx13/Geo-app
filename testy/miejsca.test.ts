import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { zlozMape } from '../src/mapa/dane.ts'
import { DZIEDZINY, MIEJSCA, kandydaci, rozpietosc, nazwyRodzaju, obiektMiejsca } from '../src/miejsca/dane.ts'
import { MIEJSCA_IDS, PANSTWA, WOJEWODZTWA } from '../src/miejsca/lista.ts'

const mapa = zlozMape(JSON.parse(readFileSync('public/dane/mapa.json', 'utf8')))
const bezOgonkow = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l')
/** Rdzeń nazwy: wystarczająco długi, żeby złapać odmianę i przymiotnik. */
const rdzenie = (n: string) => bezOgonkow(n).split(/[\s-]+/).filter((x) => x.length > 3 && !['republika', 'poludniowa', 'poludniowej', 'poludniowy', 'demokratyczna', 'stany', 'arabia'].includes(x)).map((x) => x.slice(0, Math.max(4, x.length - 3)))

describe('karty „Co tam jest”', () => {
  it('lista nazw zgadza się z kartami i z mapą', () => {
    expect(new Set(MIEJSCA.map((m) => m.id))).toEqual(new Set([...PANSTWA, ...WOJEWODZTWA]))
    expect(MIEJSCA.length).toBe(MIEJSCA_IDS.length)
    for (const r of ['panstwa', 'wojewodztwa'] as const) for (const n of nazwyRodzaju(r)) expect(obiektMiejsca(mapa, r, n), n).toBeTruthy()
  })
  it.each(MIEJSCA.map((m) => [m.id, m] as const))('%s: komplet treści', (id, m) => {
    expect(m.opisy.length).toBeGreaterThanOrEqual(2)
    expect(m.cechy.length).toBeGreaterThanOrEqual(6)
    expect(m.pf.length).toBe(3)
    expect(m.pf.some((x) => !x.p)).toBe(true)
    for (const c of m.cechy) expect(DZIEDZINY.map(([k]) => k)).toContain(c.k)
    for (const t of [...m.opisy.flatMap((o) => [o.t, o.klucz]), ...m.cechy.flatMap((c) => [c.t, c.d]), ...m.pf.flatMap((x) => [x.t, x.w]), m.nie_myl.czym]) { expect(t.trim().length).toBeGreaterThan(15); expect(t).not.toMatch(/ [–—] /); expect(t.trim()).toMatch(/[.!?]$/) }
    const r = PANSTWA.includes(id) ? 'panstwa' : 'wojewodztwa'
    expect(obiektMiejsca(mapa, r, m.nie_myl.z), m.nie_myl.z).toBeTruthy()
    expect(m.zrodla.length).toBeGreaterThan(0)
    for (const z of m.zrodla) expect(() => new URL(z)).not.toThrow()
  })
  it.each(MIEJSCA.map((m) => [m.id, m] as const))('%s: opis nie zdradza nazwy', (id, m) => {
    for (const o of m.opisy) for (const s of rdzenie(id)) expect(bezOgonkow(o.t).split(/[^a-z]+/).filter((w) => w.startsWith(s)), o.t).toEqual([])
  })
  it('do wyboru jest zawsze pięć różnych miejsc, w tym właściwe', () => {
    for (const r of ['panstwa', 'wojewodztwa'] as const) for (const n of nazwyRodzaju(r)) for (let i = 0; i < 20; i++) {
      const k = kandydaci(mapa, r, n)
      expect(new Set(k.map((o) => o.id)).size).toBe(5)
      expect(k.some((o) => o.n === n)).toBe(true)
      expect(k.every((o) => o.z === r)).toBe(true)
      // wszystkie litery muszą być widoczne naraz na globie
      expect(rozpietosc(k), k.map((o) => o.n).join()).toBeLessThan(1.1)
    }
  })
  it('nie_myl trafia do wyboru, chyba że leży po drugiej stronie globu', () => {
    const poza: string[] = []
    for (const m of MIEJSCA) if (!kandydaci(mapa, PANSTWA.includes(m.id) ? 'panstwa' : 'wojewodztwa', m.id).some((o) => o.n === m.nie_myl.z)) poza.push(m.id)
    expect(poza).toEqual(['Australia'])
  })
})
