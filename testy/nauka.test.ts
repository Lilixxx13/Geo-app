import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DZIALY, zestaw, zlozMape, ZAKRESY } from '../src/mapa/dane.ts'
import { sprawdzNazwe } from '../src/nauka/nazwy.ts'
import { doPowtorki, dzienMatury, poOdpowiedzi, ulozKolejke, odmiana } from '../src/nauka/powtorki.ts'
import { polacz, poprawny, pusty } from '../src/nauka/zapis.ts'

const mapa = zlozMape(JSON.parse(readFileSync('public/dane/mapa.json', 'utf8')))
const z = (zk: any, w: any) => zestaw(mapa, zk, w)
const wynik = (wpis: string, cel: string, zk: any, w: any) => { const l = z(zk, w), o = l.find((x) => x.n === cel); if (!o) throw new Error('nie ma ' + cel); return sprawdzNazwe(wpis, o, l) }

describe('nazwy', () => {
  it.each([
    ['polska', 'Polska', 'S', 'panstwa', 'ok'], ['moldwia', 'Mołdawia', 'E', 'panstwa', 'literowka'], ['USA', 'Stany Zjednoczone', 'S', 'panstwa', 'ok'], ['rpa', 'Republika Południowej Afryki', 'S', 'panstwa', 'ok'],
    ['iran', 'Irak', 'S', 'panstwa', 'zle'], ['austria', 'Australia', 'S', 'panstwa', 'zle'], ['słowenia', 'Słowacja', 'E', 'panstwa', 'zle'], ['niger', 'Nigeria', 'S', 'panstwa', 'zle'], ['dominika', 'Dominikana', 'S', 'panstwa', 'zle'],
    ['niderlandy', 'Holandia', 'E', 'panstwa', 'ok'], ['dynarskie', 'Góry Dynarskie', 'E', 'gory', 'ok'], ['góry dynarskie', 'Góry Dynarskie', 'E', 'gory', 'ok'], ['rzeka wisła', 'Wisła', 'P', 'rzeki', 'ok'],
    ['biskajska', 'Zatoka Biskajska', 'E', 'zatoki', 'ok'], ['morze czarne', 'Morze Czerwone', 'S', 'morza', 'zle'], ['Św. Wawrzyńca', 'Rzeka Świętego Wawrzyńca', 'S', 'rzeki', 'ok'], ['kubango', 'Okawango', 'S', 'rzeki', 'ok'],
    ['syr daria', 'Amu-daria', 'S', 'rzeki', 'zle'], ['kotte', 'Sri Dźajawardanapura Kotte', 'S', 'stolice', 'ok'], ['kijow', 'Kijów', 'E', 'stolice', 'ok'], ['śląskie', 'dolnośląskie', 'P', 'wojewodztwa', 'zle'], ['', 'Polska', 'S', 'panstwa', 'puste'],
    ['nysa', 'Nysa Kłodzka', 'P', 'rzeki', 'niepelne'], ['kongo', 'Demokratyczna Republika Konga', 'S', 'panstwa', 'zle'], ['malawi', 'Malawi', 'S', 'jeziora', 'ok'], ['Sudety', 'Sudety', 'P', 'krainy', 'ok'], ['śląska', 'Nizina Śląska', 'P', 'krainy', 'niepelne'], ['wyżyna śląska', 'Nizina Śląska', 'P', 'krainy', 'zle'], ['nizina sląska', 'Nizina Śląska', 'P', 'krainy', 'ok'],
    ['Jerozolima', 'Ramallah', 'S', 'stolice', 'zle'],
    // krótkie skróty nie przyjmują przypadkowych liter
    ['a', 'Wielka Brytania', 'E', 'panstwa', 'zle'], ['ok', 'Wielka Brytania', 'E', 'panstwa', 'zle'], ['usb', 'Stany Zjednoczone', 'S', 'panstwa', 'zle'], ['Ren', 'Niemcy', 'E', 'panstwa', 'zle'], ['uk', 'Wielka Brytania', 'E', 'panstwa', 'ok'], ['U.S.A.', 'Stany Zjednoczone', 'S', 'panstwa', 'ok'], ['r.p.a.', 'Republika Południowej Afryki', 'S', 'panstwa', 'ok'], ['RFN', 'Niemcy', 'E', 'panstwa', 'ok'],
    // literówka w nazwie, którą odróżnia tylko rodzaj
    ['wyżyna ślaksa', 'Wyżyna Śląska', 'P', 'krainy', 'literowka'], ['nizina slaska', 'Nizina Śląska', 'P', 'krainy', 'ok'], ['nizina ślaksa', 'Wyżyna Śląska', 'P', 'krainy', 'zle'],
    // zły rodzaj
    ['wyżyna mazowiecka', 'Nizina Mazowiecka', 'P', 'krainy', 'rodzaj'], ['cieśnina gdańska', 'Zatoka Gdańska', 'E', 'zatoki', 'rodzaj'], ['jezioro kaspijskie', 'Morze Kaspijskie', 'S', 'jeziora', 'ok'],
    // szyk i skróty
    ['czarne morze', 'Morze Czarne', 'E', 'morza', 'ok'], ['lubelska wyżyna', 'Wyżyna Lubelska', 'P', 'krainy', 'ok'], ['M. Czarne', 'Morze Czarne', 'E', 'morza', 'ok'], ['Wyż. Lubelska', 'Wyżyna Lubelska', 'P', 'krainy', 'ok'], ['Zat. Gdańska', 'Zatoka Gdańska', 'E', 'zatoki', 'ok'], ['Korea Płn.', 'Korea Północna', 'S', 'panstwa', 'ok'], ['Korea Płn.', 'Korea Południowa', 'S', 'panstwa', 'zle'], ['Wlk. Brytania', 'Wielka Brytania', 'E', 'panstwa', 'ok'], ['Gorzów Wlkp.', 'Gorzów Wielkopolski', 'P', 'stolicewoj', 'ok'], ['St. Lucia', 'Saint Lucia', 'S', 'panstwa', 'ok'],
    ['szczecińskie', 'Pobrzeże Szczecińskie', 'P', 'krainy', 'ok'], ['mazurskie', 'Pojezierze Mazurskie', 'P', 'krainy', 'ok'], ['amudaria', 'Amu-daria', 'S', 'rzeki', 'ok'],
    // krótkie nazwy
    ['Alppy', 'Alpy', 'E', 'gory', 'literowka'], ['Orda', 'Odra', 'P', 'rzeki', 'literowka'], ['Iran', 'Irak', 'S', 'panstwa', 'zle'],
    // część nazwy i inne prawdziwe miejsca
    ['Korea', 'Korea Północna', 'S', 'panstwa', 'niepelne'], ['Brno', 'Berno', 'E', 'stolice', 'zle'], ['Lubin', 'Lublin', 'P', 'stolicewoj', 'zle'], ['Dźwina', 'Dwina', 'E', 'rzeki', 'zle'], ['Abu Dhabi', 'Abu Zabi', 'S', 'stolice', 'ok'],
  ])('%s → %s', (wpis, cel, zk, w, ocz) => expect(wynik(wpis, cel, zk, w).w).toBe(ocz))
  it('podaje, z czym pomylono', () => expect(wynik('słowenia', 'Słowacja', 'E', 'panstwa')).toEqual({ w: 'zle', pomylone: 'Słowenia' }))
  it('każda nazwa jest przyjmowana u siebie i u nikogo innego w zestawie', () => {
    const zle: string[] = []
    for (const zk of ZAKRESY) for (const w of zk.warstwy) {
      const l = z(zk.k, w)
      for (const o of l) for (const v of [o.n, ...o.a]) {
        if (sprawdzNazwe(v, o, l).w !== 'ok') zle.push(`${zk.k}/${w}: „${v}” odrzucone dla ${o.n}`)
        for (const i of l) if (i !== o && ['ok', 'literowka'].includes(sprawdzNazwe(v, i, l).w)) zle.push(`${zk.k}/${w}: „${v}” (${o.n}) pasuje do ${i.n}`)
      }
    }
    expect(zle).toEqual([])
  }, 60_000)
})
describe('dane mapy', () => {
  it('ma spodziewane liczby', () => {
    expect(z('S', 'panstwa')).toHaveLength(197); expect(z('S', 'stolice')).toHaveLength(197); expect(z('E', 'stolice').length).toBe(z('E', 'panstwa').length)
    expect(z('P', 'wojewodztwa')).toHaveLength(16); expect(z('P', 'stolicewoj')).toHaveLength(18)
  })
  it('nie ma dwóch takich samych identyfikatorów ani pustych zestawów', () => {
    expect(mapa.poId.size).toBe(mapa.obiekty.length)
    for (const zk of ZAKRESY) for (const w of zk.warstwy) expect(z(zk.k, w).length, `${zk.k}/${w}`).toBeGreaterThan(3)
  })
  it('każdy obiekt należy do jakiegoś działu i zestawu', () => {
    const wDzialach = new Set(DZIALY.flatMap((d) => d.warstwy)), wZest = new Set(ZAKRESY.flatMap((k) => k.warstwy.flatMap((w) => z(k.k, w).map((o) => o.id))))
    expect(mapa.obiekty.filter((o) => !wDzialach.has(o.z) || !wZest.has(o.id)).map((o) => o.id)).toEqual([])
  })
})
describe('powtórki', () => {
  const D = dzienMatury - 134
  it('odstępy rosną, a błąd cofa', () => {
    let w = poOdpowiedzi(undefined, true, D, 1); expect([w.l, w.d]).toEqual([1, D + 1])
    w = poOdpowiedzi(w, true, D, 2); expect([w.l, w.d]).toEqual([1, D + 1])
    w = poOdpowiedzi(w, true, D + 1, 3); expect([w.l, w.d]).toEqual([2, D + 4])
    w = poOdpowiedzi(w, false, D + 4, 4); expect([w.l, w.d]).toEqual([0, D + 4]); expect(doPowtorki(w, D + 4)).toBe(true)
  })
  it('przed maturą wszystko wraca jeszcze raz', () => { const w = poOdpowiedzi({ l: 5, d: dzienMatury - 30, o: 5, z: 0, t: 0 }, true, dzienMatury - 30, 1); expect(w.d).toBe(dzienMatury - 2) })
  it('kolejka: zaległe, nowe, reszta', () => expect(ulozKolejke(['a', 'b', 'c'], { a: { l: 2, d: D + 5, o: 1, z: 0, t: 0 }, c: { l: 1, d: D, o: 1, z: 0, t: 0 } }, D)).toEqual(['c', 'b', 'a']))
  it('odmiana', () => expect([1, 2, 5, 12, 22, 112].map((n) => odmiana(n, 'rzecz', 'rzeczy', 'rzeczy'))).toEqual(['1 rzecz', '2 rzeczy', '5 rzeczy', '12 rzeczy', '22 rzeczy', '112 rzeczy']))
})
describe('zapis', () => {
  it('łączy dwa urządzenia: wygrywa nowsze', () => {
    const a = { ...pusty(), p: { x: { l: 1, d: 5, o: 1, z: 0, t: 10 } }, m: { q: 2 } }, b = { ...pusty(), p: { x: { l: 2, d: 9, o: 2, z: 0, t: 20 }, y: { l: 0, d: 1, o: 0, z: 1, t: 5 } }, m: { q: 1 } }
    const w = polacz(a, b); expect(w.p.x.l).toBe(2); expect(Object.keys(w.p)).toHaveLength(2); expect(w.m.q).toBe(2); expect(polacz(b, a)).toEqual(w)
  })
  it('odrzuca śmieci', () => expect(poprawny({ p: { a: 'x', b: { l: 9, d: 1, o: 1, z: 1, t: 1 } }, m: { k: 'z' } })).toEqual({ v: 1, p: { b: { l: 6, d: 1, o: 1, z: 1, t: 1 } }, m: {}, dni: {} }))
})
