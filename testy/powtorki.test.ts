import { describe, expect, it } from 'vitest'
import { dzienMatury, kiedyWroci, poOdpowiedzi, popraw } from '../src/nauka/powtorki.ts'
import { SKALY } from '../src/skaly/dane.ts'
import { readFileSync } from 'node:fs'
import { sprawdzNazwe } from '../src/nauka/nazwy.ts'

describe('kolejka w jednej rundzie', () => {
  it('pomyłka wraca po trzech pytaniach, a powtarzana coraz później', () => {
    const b: Record<string, number> = {}, k = Array.from({ length: 30 }, (_, i) => 'p' + i)
    let q = popraw(k, 'p0', false, b); expect(q.indexOf('p0')).toBe(3); expect(q).toHaveLength(30)
    q = popraw(['p0', ...q.filter((x) => x !== 'p0')], 'p0', false, b); expect(q.indexOf('p0')).toBe(7)
    q = popraw(['p0', ...q.filter((x) => x !== 'p0')], 'p0', false, b); expect(q.indexOf('p0')).toBe(15)
    q = popraw(q, 'p0', true, b); expect(q).not.toContain('p0'); expect(q).toHaveLength(29)
  })
  it('ktoś, kto na razie nic nie umie, zobaczy w 60 pytaniach wiele różnych rzeczy', () => {
    const b: Record<string, number> = {}, bylo = new Set<string>()
    let q = Array.from({ length: 44 }, (_, i) => 'p' + i)
    for (let i = 0; i < 60; i++) { bylo.add(q[0]); q = popraw(q, q[0], false, b) }
    expect(bylo.size).toBeGreaterThan(15)
  })
  it('krótka kolejka: jedno pytanie wraca od razu', () => { expect(popraw(['a'], 'a', false, {})).toEqual(['a']); expect(popraw(['a'], 'a', true, {})).toEqual([]) })
})
describe('tuż przed maturą', () => {
  it('nie obiecuje powrotu po egzaminie', () => {
    const w = poOdpowiedzi({ l: 2, d: dzienMatury - 1, o: 2, z: 0, t: 0 }, true, dzienMatury - 1)
    expect(kiedyWroci(w, dzienMatury - 1)).toBe('Przed maturą już nie musi wracać.')
    expect(kiedyWroci(poOdpowiedzi(undefined, true, dzienMatury - 60), dzienMatury - 60)).toBe('Wróci jutro.')
  })
})
describe('linia Wisły', () => {
  it('nie ma w sobie Sanu ani Dunajca', () => {
    const m = JSON.parse(readFileSync('public/dane/mapa.json', 'utf8')) as { obiekty: { z: string; n: string; g: { type: string; coordinates: unknown } }[] }
    const linie = (n: string) => { const o = m.obiekty.find((x) => x.z === 'rzeki' && x.n === n)!; return (o.g.type === 'LineString' ? [o.g.coordinates] : o.g.coordinates) as [number, number][][] }
    const w = linie('Wisła').flat()
    for (const n of ['San', 'Dunajec']) { const l = linie(n).flat(), sr = l[Math.floor(l.length / 2)]; expect(Math.min(...w.map(([x, y]) => Math.hypot(x - sr[0], y - sr[1]))), n).toBeGreaterThan(0.15) }
    expect(Math.min(...w.map((p) => p[1]))).toBeLessThan(49.75); expect(Math.max(...w.map((p) => p[1]))).toBeGreaterThan(54.2)
  })
})
describe('nazwy w całych zestawach', () => {
  it('nazwa innego obiektu z literówką w słowie rodzaju nie przechodzi', () => {
    const m = JSON.parse(readFileSync('public/dane/mapa.json', 'utf8')) as { obiekty: { z: string; n: string; a: string[] }[] }, zle: string[] = []
    for (const z of ['przyladki', 'polwyspy', 'wyspy', 'zatoki', 'ciesniny', 'jeziora', 'morza', 'gory', 'wyzyny', 'niziny', 'krainy', 'prady', 'elektrownie']) {
      const l = m.obiekty.filter((o) => o.z === z)
      for (const x of l) { const t = x.n.split(' '); if (t.length < 2 || t[0].length < 5) continue
        const wpis = [t[0].slice(0, 2) + t[0].slice(3), ...t.slice(1)].join(' ')
        for (const o of l) { const w = sprawdzNazwe(wpis, o, l).w; if (o === x ? w === 'zle' : w === 'ok' || w === 'literowka') zle.push(`${wpis} → ${o.n}: ${w}`) } }
    }
    expect(zle).toEqual([])
  })
  it('każda skała ma tryb, w którym można o nią zapytać', () => { for (const s of SKALY) expect(s.opis.length, s.id).toBeGreaterThan(0) })
})
