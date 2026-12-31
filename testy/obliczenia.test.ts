import { describe, expect, it } from 'vitest'
import { DZIALY_OBLICZEN, KIERUNKI, MIASTA_CZAS, MIASTA_SLONCE, liczba, noweZadanie, ocen, zapisz, zZiarna, type IdDzialu, type Zadanie } from '../src/obliczenia/zadania.ts'

const ILE = 4000
const seria = (d: IdDzialu, rodzaj?: string, ile = ILE) => Array.from({ length: ile }, (_, i) => noweZadanie(d, zZiarna(i * 7919 + 13), rodzaj))
const RAD = Math.PI / 180
/** Wynik liczony od nowa, tylko z liczb podanych w treści zadania i innymi wzorami niż w programie. */
const nr = (s: string) => +s.replace(/\s/g, '').replace(',', '.').replace('−', '-')
const jeden = (z: Zadanie, re: RegExp) => { const m = re.exec(z.tresc); if (!m) throw new Error(`${re} nie pasuje: ${z.tresc}`); return m.slice(1) }
const L = '(−?[\\d\\s]*\\d(?:,\\d+)?)'
const katMin = (st: string, min?: string) => +st + +(min ?? 0) / 60
const NIEZALEZNIE: Record<string, (z: Zadanie) => number> = {
  'azymut/pomiar': (z) => { const r = z.rys as any, x = Math.sin(r.kat * RAD), y = Math.cos(r.kat * RAD), a = Math.atan2(x, y) / RAD; return Math.round(a < 0 ? a + 360 : a) },
  'azymut/powrot': (z) => { const a = nr(jeden(z, /azymut (\d+)°/)[0]) * RAD, w = Math.atan2(-Math.sin(a), -Math.cos(a)) / RAD; return Math.round(w < 0 ? w + 360 : w) },
  'azymut/kierunek': (z) => { const a = nr(jeden(z, /azymut (\d+)°/)[0]) * RAD; let naj = -2, k = 0; for (let i = 0; i < 8; i++) { const c = Math.cos(a - i * 45 * RAD); if (c > naj) { naj = c; k = i * 45 } } return k },
  'skala/teren': (z) => { const sk = nr(jeden(z, new RegExp(`skalę 1 : ${L}`))[0]), cm = (z.rys as any).cm * sk; return z.jedn === 'km' ? cm / 100_000 : cm / 100 },
  'skala/mapa': (z) => { const [m, j] = jeden(z, new RegExp(`w terenie ${L} (km|m) `)), sk = nr(jeden(z, new RegExp(`skali 1 : ${L}`))[0]); return (nr(m) * (j === 'km' ? 100_000 : 100)) / sk },
  slonce: (z) => { // wzór kulisty: sin h = sin φ sin δ + cos φ cos δ
    const [st, min, pol] = jeden(z, /\((\d+)°(?:(\d+)′)?([NS])\)/), f = katMin(st, min) * (pol === 'S' ? -1 : 1) * RAD, d = (/czerwca/.test(z.tresc) ? 1 : /grudnia/.test(z.tresc) ? -1 : 0) * (23 + 26 / 60) * RAD
    return Math.round((Math.asin(Math.min(1, Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d))) / RAD) * 60)
  },
  'slonce/szerokosc': (z) => { // szukanie po całym południku miejsca, w którym Słońce góruje tak wysoko i po tej stronie
    const [st, min] = jeden(z, /na wysokości (\d+)°(?:(\d+)′)?,/), h = katMin(st, min), d = /czerwca/.test(z.tresc) ? 1406 : /grudnia/.test(z.tresc) ? -1406 : 0, pd = /po południowej/.test(z.tresc)
    const pasuja: number[] = []
    for (let f = -5400; f <= 5400; f++) if ((pd ? f > d : f < d) && Math.abs(90 - Math.abs(f - d) / 60 - h) < 1e-6) pasuja.push(f)
    expect(pasuja).toHaveLength(1)
    return pasuja[0]
  },
  czas: (z) => { // przez czas na południku 0°
    const dl = [...z.tresc.matchAll(/\((\d+)°([EW])?\)/g)].map((m) => +m[1] * (m[2] === 'W' ? -1 : 1)), t = /właśnie góruje/.test(z.tresc) ? 12 : (() => { const [g, m] = jeden(z, /jest (\d+):(\d\d) czasu/); return +g + +m / 60 })()
    return Math.round((t - dl[0] / 15 + dl[1] / 15) * 60)
  },
  'czas/dlugosc': (z) => { const g = [...z.tresc.matchAll(/(\d+):(\d\d)/g)].map((m) => +m[1] + +m[2] / 60), [st, l] = jeden(z, /\((\d+)°([EW])?\)/); return Math.round(((g[1] - g[0]) * 15 + +st * (l === 'W' ? -1 : 1)) * 60) },
  'spadek/rzeka': (z) => { const [a, b] = [...z.tresc.matchAll(/wysokości (\d+) m/g)].map((m) => +m[1]), km = +jeden(z, /ma (\d+) km/)[0]; return ((a - b) / (km * 1000)) * 1000 },
  'spadek/teren': (z) => { const [a, b] = [...z.tresc.matchAll(/wysokości (\d+) m/g)].map((m) => +m[1]), m = +jeden(z, /poziomie, to (\d+) m/)[0]; return ((a - b) / m) * 100 },
  temperatura: (z) => { const h = [...z.tresc.matchAll(/wysokości (\d+) m/g)].map((m) => +m[1]), t = nr(jeden(z, new RegExp(`jest ${L}°C`))[0]); return t - (h[1] - h[0]) * 0.006 },
}

describe('losowanie zadań', () => {
  for (const d of DZIALY_OBLICZEN) for (const r of d.rodzaje) it(`${d.id}/${r}: wynik zgadza się z osobnym rachunkiem`, () => {
    const licz = NIEZALEZNIE[`${d.id}/${r}`] ?? NIEZALEZNIE[d.id]
    for (const z of seria(d.id, r)) {
      expect(z.rodzaj).toBe(r)
      expect(licz(z), z.tresc).toBeCloseTo(z.odp, 6)
      expect(z.kroki.at(d.id === 'slonce' && r === 'szerokosc' ? -2 : -1), z.odpTekst).toContain(r === 'kierunek' ? z.odpTekst.split(' (')[0] : z.odpTekst.replace(/ (cm|km|m)$/, ''))
    }
  })
  it('odpowiedź ze wzoru zawsze przechodzi, a pułapka nigdy', () => {
    for (const d of DZIALY_OBLICZEN) for (const z of seria(d.id)) {
      const wpis = z.typ === 'kierunek' ? KIERUNKI[z.odp / 45][0] : z.odpTekst
      expect(ocen(z, wpis), z.tresc + ' ' + wpis).toMatchObject({ w: 'ok' })
      expect(zapisz(z, z.odp)).toBe(z.typ === 'kierunek' ? KIERUNKI[z.odp / 45][1] : z.jedn === 'm' || z.odpTekst.endsWith(' m') ? `${liczba(z.odp)} m` : z.odpTekst)
      for (const p of z.pulapki) {
        expect(p.t.length).toBeGreaterThan(10)
        if (z.typ === 'kierunek' || z.typ === 'liczba') { const o = ocen(z, z.typ === 'kierunek' ? KIERUNKI[p.x / 45][0] : String(p.x)); expect(o.w, `${z.tresc} pułapka ${p.x}`).not.toBe('ok') }
      }
    }
  })
  it('liczby są realne i bez błędów zaokrąglenia', () => {
    for (const d of DZIALY_OBLICZEN) for (const z of seria(d.id)) {
      const wszystko = [z.tytul, z.tresc, z.odpTekst, z.czesty, ...z.kroki, ...z.pulapki.map((p) => p.t)].join(' ')
      expect(wszystko).not.toMatch(/undefined|NaN|\d\.\d|−−|, ,|\d,\d{4}|-\d/)
      if (d.id === 'slonce' && z.rodzaj !== 'szerokosc') { expect(z.odp).toBeGreaterThanOrEqual(8 * 60); expect(z.odp).toBeLessThanOrEqual(90 * 60) }
      if (z.typ === 'czas') { expect(z.odp).toBeGreaterThanOrEqual(0); expect(z.odp).toBeLessThan(1440) }
      if (z.rys.r === 'skala') { expect(z.rys.cm).toBeLessThanOrEqual(10); expect(z.rys.cm).toBeGreaterThanOrEqual(2.5) }
    }
  })
  it('są obie półkule i Słońce po północnej stronie nieba', () => {
    const r = seria('slonce').map((z) => z.rys as any)
    for (const [polk, strona] of [[1, 'S'], [1, 'N'], [-1, 'N'], [-1, 'S']]) expect(r.some((x) => Math.sign(x.fi) === polk && x.strona === strona), `${polk}${strona}`).toBe(true)
    for (const z of seria('slonce', 'zwrotniki', 500)) expect((z.rys as any).fi > 0 ? 'N' : 'S').toBe((z.rys as any).strona)
  })
  it('to samo ziarno daje to samo zadanie', () => { for (const d of DZIALY_OBLICZEN) expect(noweZadanie(d.id, zZiarna(5))).toEqual(noweZadanie(d.id, zZiarna(5))) })
  it('miasta mają sensowne współrzędne', () => { for (const [n, m] of MIASTA_SLONCE) expect(Math.abs(m), n).toBeLessThan(66 * 60); for (const [n, , dl] of MIASTA_CZAS) expect(Math.abs(dl), n).toBeLessThan(180) })
})

/** Pierwsze zadanie, które spełnia warunek. */
const znajdz = (d: IdDzialu, r: string, f: (z: Zadanie) => boolean) => { const z = seria(d, r).find(f); if (!z) throw new Error('nie ma takiego zadania'); return z }
const co = (z: Zadanie, wpis: string) => { const o = ocen(z, wpis); return o.w === 'zle' ? o.t : o.w }

describe('czytanie odpowiedzi', () => {
  const lato = znajdz('slonce', 'przesilenie', (z) => /Warszawie.*czerwca/.test(z.tresc)) // 61°12′
  const zima = znajdz('slonce', 'przesilenie', (z) => /Suwałkach.*grudnia/.test(z.tresc)) // 12°28′
  it.each(['61°12′', "61°12'", '61 12', '61º12ʹ', '61° 12′', '61st 12min', '61 stopni 12 minut', '61,2', '61.2', '61,2°', ' 61°12 ', '61°12’'])('wysokość %s', (w) => expect(ocen(lato, w).w).toBe('ok'))
  it.each(['61°11′', '61', '60,2', '61°21′'])('zła wysokość %s', (w) => expect(ocen(lato, w).w).toBe('zle'))
  it.each([['12,47', 'ok'], ['12,5', 'ok'], ['12.4', 'zle'], ['13', 'zle']])('ułamek stopnia %s: %s', (w, ocz) => expect(ocen(zima, w).w).toBe(ocz))
  it('ułamek z dokładnością do dziesiątej części przechodzi', () => { for (const z of seria('slonce')) if (!z.polkule) expect(ocen(z, liczba(z.odp / 60, 1)).w, z.odpTekst).toBe('ok') })
  it('minuty zapisane po przecinku wymagają poprawki, a nie są błędem', () => expect(ocen(zima, '12,28')).toMatchObject({ w: 'uwaga', t: expect.stringContaining('12°28′') }))
  it('same stopnie to za mało', () => expect(co(zima, '12')).toMatch(/minut/))
  it.each(['', '  ', 'nie wiem', '61°75′', '61°12′N', '1.2.3', '6112', '612'])('nie da się ocenić: %s', (w) => expect(ocen(lato, w).w).toBe('uwaga'))
  it('szerokość wymaga litery', () => {
    const z = znajdz('slonce', 'szerokosc', (x) => x.odp === -(33 * 60 + 52))
    expect(ocen(z, '33°52′')).toMatchObject({ w: 'uwaga', t: expect.stringContaining('N albo S') })
    for (const w of ['33°52′S', '33 52 s', '33,87 S', '33,9S', '33°52\' S']) expect(ocen(z, w).w, w).toBe('ok')
    expect(co(z, '33°52′N')).toMatch(/Zła półkula/)
    expect(ocen(z, '33°52′E').w).toBe('uwaga')
  })
  it('godzina', () => {
    const z = znajdz('czas', 'godzina', (x) => x.odp % 60 > 9 && x.odp > 780), [g, m] = z.odpTekst.split(':')
    for (const w of [`${g}:${m}`, `${g}.${m}`, `${g},${m}`, `${g} ${m}`, `${g}${m}`, `${g} h ${m} min`, `godz. ${g}.${m}`]) expect(ocen(z, w).w, w).toBe('ok')
    expect(ocen(z, `${g}:99`).w).toBe('uwaga'); expect(ocen(z, '25:00').w).toBe('uwaga')
  })
  it('liczby z przecinkiem, kropką, minusem i jednostką', () => {
    const t = znajdz('temperatura', 'wgore', (z) => z.odp < -1 && z.odp % 1 !== 0), v = String(Math.abs(t.odp))
    for (const w of ['-' + v, '−' + v.replace('.', ','), `– ${v}`, `-${v} °C`, `-${v}c`]) expect(ocen(t, w).w, w).toBe('ok')
    const km = znajdz('skala', 'teren', (z) => z.jedn === 'km' && z.odp === 3)
    for (const w of ['3', '3,0 km', '3000 m', '3 000 m', '300000 cm']) expect(ocen(km, w).w, w).toBe('ok')
    expect(ocen(km, '3 mile').w).toBe('uwaga')
    const rz = znajdz('spadek', 'rzeka', (z) => z.odp === 20)
    for (const w of ['20', '20‰', '2%']) expect(ocen(rz, w).w, w).toBe('ok')
  })
  it('azymut: dokładność do 5° i przejście przez północ', () => {
    const z = znajdz('azymut', 'pomiar', (x) => x.odp === 65)
    for (const w of ['65', '60', '70°', '67,5']) expect(ocen(z, w).w, w).toBe('ok')
    expect(ocen(z, '58').w).toBe('zle'); expect(ocen(z, '361').w).toBe('uwaga'); expect(ocen(z, '-65').w).toBe('uwaga')
  })
})

describe('nazwanie typowego błędu', () => {
  it('zły znak deklinacji', () => { const z = znajdz('slonce', 'przesilenie', (x) => /Warszawie.*czerwca/.test(x.tresc)); expect(co(z, '14°20′')).toMatch(/Zły znak deklinacji/); expect(co(z, '37°46′')).toMatch(/Zabrakło deklinacji/); expect(co(z, '61°13′')).toMatch(/23°27′/); expect(co(z, '62°12′')).toMatch(/89°60′/); expect(co(z, '14,3')).toMatch(/Zły znak/) })
  it('półkula południowa ma odwrotne pory roku', () => { const z = znajdz('slonce', 'przesilenie', (x) => /Sydney.*grudnia/.test(x.tresc)); expect(z.odpTekst).toBe('79°34′'); expect(co(z, '32°42′')).toMatch(/lato/) })
  it('wynik powyżej 90°', () => { const z = znajdz('slonce', 'zwrotniki', (x) => /Bangkoku/.test(x.tresc)); expect(z.odpTekst).toBe('80°19′'); expect(co(z, '99°41′')).toMatch(/za zenitem/) })
  it('kilometry i centymetry', () => { const z = znajdz('skala', 'teren', (x) => x.jedn === 'km' && x.odp === 4.5); expect(co(z, '45')).toMatch(/10 razy za duży/); expect(co(z, '0,45')).toMatch(/10 razy za mały/); expect(co(z, '4500')).toMatch(/w metrach/) })
  it('wschód zamieniony z zachodem', () => { for (const z of [...seria('czas', 'godzina', 300), ...seria('czas', 'poludnie', 300)]) { const r = z.rys as any, g = (((2 * r.a.t - r.b.t) % 1440) + 1440) % 1440; expect(co(z, `${Math.floor(g / 60)}:${String(g % 60).padStart(2, '0')}`)).toMatch(/Wschód zamieniony/) } })
  it('procenty, promile i różnica wysokości', () => { const z = znajdz('spadek', 'rzeka', (x) => x.odp === 20); expect(co(z, '2')).toMatch(/procentach/); expect(co(z, '50')).toMatch(/złą stronę/); const r = z.rys as any; expect(co(z, String(r.gora / r.dlug))).toMatch(/wysokość źródła/) })
  it('temperatura w złą stronę', () => { for (const z of seria('temperatura', 'wgore', 300)) { const r = z.rys as any; expect(co(z, String(Math.round((r.dol.t + r.roznica) * 10) / 10))).toMatch(/Zły kierunek/) } })
  it('azymut z powrotem i w złą stronę', () => { const z = znajdz('azymut', 'pomiar', (x) => x.odp === 65); expect(co(z, '295')).toMatch(/złą stronę/); expect(co(z, '245')).toMatch(/z B do A/); expect(co(z, '25')).toMatch(/od wschodu/) })
})

describe('odpowiedzi zapisane po ludzku', () => {
  const z = (c: Partial<Zadanie>): Zadanie => ({ dzial: 'skala', rodzaj: '', tytul: '', tresc: '', pole: '', typ: 'liczba', jedn: 'km', wstaw: [], odp: 1.5, tol: 0.01, odpTekst: '', kroki: [], czesty: '', pulapki: [], rys: {} as any, ...c })
  it('jednostki i znaki słowami', () => {
    expect(ocen(z({}), '1,5 kilometra').w).toBe('ok')
    expect(ocen(z({}), '1500 metrów').w).toBe('ok')
    expect(ocen(z({ jedn: '%', odp: 25, dzial: 'spadek' }), '25 procent').w).toBe('ok')
    expect(ocen(z({ jedn: '‰', odp: 0.8, dzial: 'spadek' }), '0,8 promila').w).toBe('ok')
    expect(ocen(z({ jedn: '°C', odp: -0.2, dzial: 'temperatura' }), 'minus 0,2').w).toBe('ok')
    expect(ocen(z({ jedn: '°C', odp: -0.2, dzial: 'temperatura' }), '-0,2 stopnia Celsjusza').w).toBe('ok')
    expect(ocen(z({ typ: 'czas', jedn: '', odp: 336, tol: 0, dzial: 'czas' }), 'godzina 5:36').w).toBe('ok')
    const fi = z({ typ: 'kat', jedn: '°', odp: 3134, tol: 0, dzial: 'slonce', polkule: 'NS' })
    for (const t of ['52°14′ płn.', '52°14′N', '52 14 N', '52 stopnie 14 minut północnej']) expect(ocen(fi, t).w, t).toBe('ok')
    expect(ocen({ ...fi, odp: -3134 }, '52°14′ płd').w).toBe('ok')
    expect(ocen(fi, '52°14′ płd').w).toBe('zle')
  })
  it('mówi, co jest nie tak, zamiast odesłać do rachunku', () => {
    const h = z({ typ: 'kat', jedn: '°', odp: 37 * 60 + 46, tol: 0, dzial: 'slonce' })
    expect(ocen(h, '37,8').w).toBe('ok')
    expect(ocen(h, '37,7')).toMatchObject({ w: 'zle', t: expect.stringContaining('37,8°') })
    expect(ocen(h, '-37°46′').w).toBe('uwaga')
    expect(zapisz(z({ jedn: '‰' }), 0.0008)).toBe('0,0008‰')
    for (let i = 0; i < 300; i++) { const q = noweZadanie('czas', zZiarna(i), 'godzina'), o = ocen(q, zapisz(q, (q.odp + 720) % 1440)); expect(o.w).toBe('zle'); expect((o as any).t.length).toBeGreaterThan(10) }
  })
})
