/* Globus rysowany na <canvas>: obracany, przybliżany, klikalny. Po przybliżeniu wygląda jak płaska mapa. */
import { geoArea, geoContains, geoDistance, geoGraticule, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo'
import type { Geometry, Position } from 'geojson'
import { kazdyPunkt, type Mapa, type Obiekt, type Warstwa } from './dane.ts'

const RAD = Math.PI / 180, DEG = 180 / Math.PI
const K = {
  woda: '#cfe0e6', lad: '#fffaf0', ladTlo: '#f3ebda', linia: '#1b1916', siatka: 'rgba(27,25,22,.09)', rzeka: '#4f879e', rzekaTlo: 'rgba(95,147,168,.5)',
  cel: '#ff5a1f', ok: '#1d7a5f', zle: '#b3261e', kand: '#f6b48f', cieply: '#c8402f', zimny: '#2f6fb3', papier: '#fffaf0',
}
const WYPELNIENIE: Partial<Record<Warstwa, [string, string]>> = {
  gory: ['rgba(176,150,104,.62)', 'rgba(120,96,56,.75)'], wyzyny: ['rgba(214,176,108,.55)', 'rgba(140,104,44,.7)'], niziny: ['rgba(148,176,120,.5)', 'rgba(84,112,60,.7)'],
  kotliny: ['rgba(222,190,128,.6)', 'rgba(140,104,44,.7)'], krainy: ['rgba(200,184,140,.45)', 'rgba(100,84,48,.7)'],
  morza: ['rgba(110,160,182,.4)', 'rgba(60,108,130,.65)'], zatoki: ['rgba(90,144,168,.55)', 'rgba(50,96,118,.8)'], ciesniny: ['rgba(90,144,168,.7)', 'rgba(40,84,106,.9)'],
  wyspy: ['rgba(224,200,150,.75)', 'rgba(100,78,36,.85)'], polwyspy: ['rgba(224,200,150,.6)', 'rgba(100,78,36,.7)'], jeziora: ['#86b4c6', 'rgba(50,96,118,.8)'],
  przyladki: ['rgba(70,108,128,.6)', 'rgba(40,74,92,.9)'], parki: ['#8fb87c', K.linia], surowce: ['#e0b25a', K.linia], elektrownie: ['#f0dc6a', K.linia], panstwa: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)'], wojewodztwa: [K.lad, K.linia],
}
export type Stan = 'ok' | 'zle' | 'kand'
interface Cecha { o: Obiekt | null; g: Geometry; p: [number, number]; m: number; A: number; punkt: boolean; linia: boolean; lo?: Geometry | null }
export interface Odstepy { l: number; t: number; r: number; b: number }

const odl = (a: Position, b: Position) => geoDistance(a as [number, number], b as [number, number])
function cecha(o: Obiekt | null, g: Geometry, p?: [number, number]): Cecha {
  let s = p
  if (!s) kazdyPunkt(g, (q) => { s ??= [q[0], q[1]] })
  let m = 0
  kazdyPunkt(g, (q) => { const h = odl(s!, q); if (h > m) m = h })
  const punkt = g.type === 'Point', linia = g.type.endsWith('LineString')
  let A = 0
  if (!punkt && !linia) A = g.type === 'MultiPolygon' ? Math.max(...g.coordinates.map((c) => geoArea({ type: 'Polygon', coordinates: c }))) : geoArea(g)
  return { o, g, p: s!, m, A, punkt, linia }
}

export class Globus {
  rot: [number, number] = [-17, -46]
  z = 1
  maxZ = 80
  odstepy: Odstepy = { l: 0, t: 0, r: 0, b: 0 }
  /** false: bez kropek przy małych krajach i bez obwódki wokół celu (globus na ekranie startowym) */
  kropki = true
  stan: Record<string, Stan> = {}
  cel: string | null = null
  podpis: { t: string; p: [number, number] } | null = null
  /** Litery przy obiektach, jak na mapach w arkuszach: id → „A”. */
  litery: Record<string, string> = {}
  /** Jeśli ustawione, palec trafia tylko w te obiekty. */
  tylko: Set<string> | null = null
  onTap?: (o: Obiekt | null, trafione: Obiekt[]) => void

  private c: CanvasRenderingContext2D
  private proj = geoOrthographic().clipAngle(90).precision(0.7)
  private path
  private kraje: Cecha[]
  private krajPoNazwie: Map<string, Cecha>
  private woj: Cecha[]
  private jeziora: Cecha[]
  private rzeki: Cecha[]
  private akt: Cecha[] = []
  private pamiec = new Map<string, Cecha>()
  private warstwa: Warstwa = 'panstwa'
  private polska = false
  private siatka = geoGraticule().step([15, 15])()
  private pt = new Map<number, [number, number]>()
  private start: { t: number; d: number } | null = null
  private raf = 0
  private anim = 0
  private wRuchu = 0
  private W = 0
  private H = 0
  private q = 1
  private kat = 1
  private ro: ResizeObserver
  private sprzatanie = new AbortController()
  private spokojnie = matchMedia('(prefers-reduced-motion: reduce)')

  constructor(private cv: HTMLCanvasElement, private d: Mapa) {
    this.c = cv.getContext('2d')!
    this.path = geoPath(this.proj, this.c)
    const lo = new Map(d.krajeLo.map((k) => [k.n, k.g]))
    this.kraje = d.kraje.map((k) => ({ ...cecha(null, k.g, k.p), lo: lo.get(k.n) ?? null }))
    this.krajPoNazwie = new Map(d.kraje.map((k, i) => [k.n, this.kraje[i]]))
    this.woj = d.woj.map((w) => cecha(null, w.g, w.p))
    this.jeziora = d.jeziora.map((g) => cecha(null, g))
    this.rzeki = d.rzeki.map((g) => cecha(null, g))
    const o = { signal: this.sprzatanie.signal }
    cv.addEventListener('pointerdown', (e) => this.dol(e), o)
    cv.addEventListener('pointermove', (e) => this.ruch(e), o)
    cv.addEventListener('pointerup', (e) => this.gora(e), o)
    // bez tego telefon wciska jeszcze przycisk, który po odpowiedzi pojawił się pod palcem
    cv.addEventListener('touchend', (e) => e.preventDefault(), { passive: false, ...o })
    cv.addEventListener('pointercancel', (e) => { this.pt.delete(e.pointerId); this.start = null }, o)
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.przybliz(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), this.xy(e)) }, { passive: false, ...o })
    this.ro = new ResizeObserver(() => this.rozmiar())
    this.ro.observe(cv)
    this.rozmiar()
  }
  zniszcz() { this.ro.disconnect(); this.sprzatanie.abort(); cancelAnimationFrame(this.raf); cancelAnimationFrame(this.anim); clearTimeout(this.wRuchu) }

  ustawZestaw(warstwa: Warstwa, obiekty: Obiekt[], polska: boolean) {
    this.warstwa = warstwa
    this.polska = polska
    this.akt = obiekty.map((o) => this.cechaObiektu(o)).sort((a, b) => b.A - a.A)
    this.rysuj()
  }
  private cechaObiektu(o: Obiekt) {
    let f = this.pamiec.get(o.id)
    if (!f) { f = cecha(o, o.g, o.p); if (o.z === 'panstwa') f.lo = this.krajPoNazwie.get(o.n)?.lo; this.pamiec.set(o.id, f) }
    return f
  }
  private otoczenie(o: Obiekt): Cecha | null {
    if (o.z === 'stolice') return this.krajPoNazwie.get(o.k!) ?? null
    if (o.z === 'stolicewoj') return this.woj[this.d.woj.findIndex((w) => w.n === o.k)] ?? null
    return null
  }

  private xy(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.cv.getBoundingClientRect(), k = this.W / (r.width || 1)
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]
  }
  private rozmiar() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight
    if (!w || !h) return
    this.q = Math.min(devicePixelRatio || 1, 2); this.W = w; this.H = h
    this.cv.width = Math.round(w * this.q); this.cv.height = Math.round(h * this.q)
    this.maluj()
  }
  private wolne() { const o = this.odstepy; return Math.max(120, Math.min(this.W - o.l - o.r, this.H - o.t - o.b)) }
  private skala() { return this.wolne() * 0.455 * this.z }
  private srodek(): [number, number] { const o = this.odstepy; return [(this.W + o.l - o.r) / 2, (this.H + o.t - o.b) / 2] }
  private ustaw() { this.proj.rotate(this.rot).scale(this.skala()).translate(this.srodek()).clipExtent([[-60, -60], [this.W + 60, this.H + 60]]) }
  rysuj() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.maluj() }) }
  private rusza() { clearTimeout(this.wRuchu); this.wRuchu = window.setTimeout(() => { this.wRuchu = 0; this.rysuj() }, 140) }
  private widac(f: Cecha) { return odl([-this.rot[0], -this.rot[1]], f.p) < this.kat + f.m + 0.02 }
  private przod(p: [number, number]) { return odl([-this.rot[0], -this.rot[1]], p) < 1.5 }

  private maluj() {
    if (!this.W) return
    const c = this.c
    this.ustaw()
    const R = this.proj.scale(), [cx, cy] = this.proj.translate()
    const zasieg = Math.hypot(Math.max(cx, this.W - cx), Math.max(cy, this.H - cy))
    this.kat = R > zasieg ? Math.asin(zasieg / R) : Math.PI / 2
    const zgrubnie = this.z < 2.1 || (this.wRuchu > 0 && this.z < 5)
    const P = (g: Geometry | { type: 'Sphere' }) => { this.path(g as GeoPermissibleObjects) }
    const G = (f: Cecha) => { if (!zgrubnie || f.lo === undefined) P(f.g); else if (f.lo) P(f.lo) }
    c.setTransform(this.q, 0, 0, this.q, 0, 0)
    c.clearRect(0, 0, this.W, this.H)
    c.lineJoin = c.lineCap = 'round'
    const kula = Math.max(0, Math.min(1, (3.2 - this.z) / 1.8))
    if (kula > 0) {
      const g = c.createRadialGradient(cx + R * 0.05, cy + R * 0.09, R * 0.9, cx + R * 0.05, cy + R * 0.09, R * 1.1)
      g.addColorStop(0, `rgba(70,52,20,${0.3 * kula})`); g.addColorStop(1, 'rgba(70,52,20,0)')
      c.fillStyle = g; c.fillRect(0, 0, this.W, this.H)
    }
    c.beginPath()
    if (R < zasieg * 1.02) c.arc(cx, cy, R, 0, 7); else P({ type: 'Sphere' })
    c.fillStyle = K.woda; c.fill()
    if (this.z < 12) { c.beginPath(); P(this.siatka); c.strokeStyle = K.siatka; c.lineWidth = 1; c.stroke() }

    const w = this.warstwa, dokl = Math.min(1, this.z / 5)
    const kr = this.kraje.filter((f) => this.widac(f)), akt = this.akt.filter((f) => this.widac(f))
    const morskie = w === 'morza' || w === 'zatoki' || w === 'ciesniny'
    const wypelnij = (f: Cecha, kolor: string, obrys?: string, gr = 1) => {
      c.beginPath(); G(f)
      if (f.linia) { c.strokeStyle = kolor; c.lineWidth = gr; c.stroke(); return }
      c.fillStyle = kolor; c.fill()
      if (obrys) { c.strokeStyle = obrys; c.lineWidth = gr; c.stroke() }
    }
    const [wyp, obr] = WYPELNIENIE[w] ?? ['rgba(0,0,0,0)', 'rgba(0,0,0,0)']
    const kolor = (f: Cecha) => { const s = this.stan[f.o!.id]; return s ? K[s] : null }
    if (morskie) for (const f of akt) if (!f.linia) wypelnij(f, wyp, obr, 0.8)

    c.beginPath(); kr.forEach(G); c.fillStyle = this.polska ? K.ladTlo : K.lad; c.fill()
    if (this.polska) { c.beginPath(); this.woj.forEach((f) => P(f.g)); c.fillStyle = K.lad; c.fill() }
    if (!morskie && w !== 'panstwa' && w !== 'jeziora') for (const f of akt) if (!f.linia && !f.punkt) wypelnij(f, wyp, obr, 0.8)
    c.beginPath(); for (const f of this.jeziora) if (f.m * R > (zgrubnie ? 5 : 2) && this.widac(f)) P(f.g)
    c.fillStyle = K.woda; c.fill(); c.strokeStyle = 'rgba(95,147,168,.55)'; c.lineWidth = 0.6; c.stroke()
    if (w === 'jeziora') for (const f of akt) wypelnij(f, wyp, obr, 0.8)
    if (w !== 'rzeki') { c.beginPath(); for (const f of this.rzeki) if (this.widac(f)) P(f.g); c.strokeStyle = K.rzekaTlo; c.lineWidth = 0.8; c.stroke() }
    else for (const f of akt) wypelnij(f, K.rzeka, undefined, 1.7 + dokl * 1.3)

    for (const f of akt) {
      const k = kolor(f)
      if (w === 'prady' || !k || f.punkt || f.o!.id === this.cel) continue
      if (f.linia) wypelnij(f, k, undefined, 3.4)
      else { c.globalAlpha = 0.74; wypelnij(f, k); c.globalAlpha = 1 }
    }
    // kolor prądu zawsze mówi, czy jest ciepły; wynik odpowiedzi widać po zielonym albo czarnym obrysie
    if (w === 'prady') for (const f of akt) if (f.o!.id !== this.cel) {
      const s = this.stan[f.o!.id]
      if (s) this.prad(f, s === 'ok' ? K.ok : K.linia, 7, 1)
      this.prad(f, f.o!.t === 'ciepły' ? K.cieply : K.zimny, s ? 3 : 2.6, s ? 1 : 0.8)
    }
    const granice = w === 'panstwa' || w === 'stolice'
    c.beginPath(); kr.forEach(G); c.strokeStyle = granice ? 'rgba(27,25,22,.72)' : 'rgba(27,25,22,.34)'; c.lineWidth = granice ? 0.7 + dokl * 0.5 : 0.6; c.stroke()
    if (this.polska) { c.beginPath(); this.woj.forEach((f) => P(f.g)); const g = w === 'wojewodztwa' || w === 'stolicewoj'; c.strokeStyle = g ? K.linia : 'rgba(27,25,22,.22)'; c.lineWidth = g ? 1.3 : 0.7; c.stroke() }
    if (morskie) for (const f of akt) if (f.linia) wypelnij(f, obr, undefined, 3)

    const cel = this.cel ? this.akt.find((f) => f.o!.id === this.cel) : undefined
    if (cel) {
      const tlo = this.otoczenie(cel.o!)
      if (tlo) { c.globalAlpha = 0.3; wypelnij(tlo, K.cel); c.globalAlpha = 1; c.beginPath(); G(tlo); c.strokeStyle = K.linia; c.lineWidth = 1.6; c.stroke() }
      else if (w === 'prady') { this.prad(cel, K.linia, 10, 1); this.prad(cel, cel.o!.t === 'ciepły' ? '#ff5a3c' : '#4a9be8', 5, 1) }
      else if (cel.linia) { wypelnij(cel, 'rgba(255,250,240,.9)', undefined, 9); wypelnij(cel, K.cel, undefined, 4.6) }
      else if (!cel.punkt) wypelnij(cel, K.cel, K.linia, 1.6)
    }
    for (const f of akt) {
      if (!this.kropki || f === cel || !this.przod(f.p)) continue
      const maly = f.punkt || (!f.linia && Math.sqrt(f.A) * R < 7)
      if (!maly) continue
      const q = this.proj(f.p)!
      c.beginPath(); c.arc(q[0], q[1], f.punkt ? 5 : 3.6, 0, 7); c.fillStyle = kolor(f) ?? (f.punkt && WYPELNIENIE[w]?.[1] === K.linia ? wyp : K.papier); c.fill(); c.strokeStyle = K.linia; c.lineWidth = f.punkt ? 1.5 : 1; c.stroke()
    }
    if (cel && this.kropki && this.przod(cel.p)) {
      const q = this.proj(cel.p)!
      if (cel.punkt) { c.beginPath(); c.arc(q[0], q[1], 8, 0, 7); c.fillStyle = K.cel; c.fill(); c.strokeStyle = K.linia; c.lineWidth = 2; c.stroke() }
      else if (!cel.linia && Math.sqrt(cel.A) * R < 16) { c.beginPath(); c.arc(q[0], q[1], 17, 0, 7); c.strokeStyle = K.cel; c.lineWidth = 3; c.stroke() }
      else if (cel.linia && cel.m * R < 14) { c.beginPath(); c.arc(q[0], q[1], 17, 0, 7); c.strokeStyle = K.cel; c.lineWidth = 3; c.stroke() }
    }
    for (const { l, q } of this.miejscaLiter()) {
      c.beginPath(); c.arc(q[0], q[1], 13, 0, 7); c.fillStyle = K.linia; c.fill(); c.strokeStyle = K.papier; c.lineWidth = 1.5; c.stroke()
      c.font = '700 15px "Instrument Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = K.papier; c.fillText(l, q[0], q[1] + 1); c.textAlign = 'left'
    }
    if (kula > 0) {
      const g = c.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.1, cx, cy, R)
      g.addColorStop(0, `rgba(255,255,255,${0.34 * kula})`); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.8, `rgba(40,54,60,${0.07 * kula})`); g.addColorStop(1, `rgba(40,54,60,${0.36 * kula})`)
      c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = `rgba(27,25,22,${0.85 * kula})`; c.lineWidth = 1.4; c.stroke()
    }
    if (this.podpis && this.przod(this.podpis.p)) {
      const q = this.proj(this.podpis.p)!
      c.font = '600 16px "Instrument Sans", system-ui, sans-serif'
      const s = c.measureText(this.podpis.t).width + 24, x = Math.max(8, Math.min(this.W - s - 8, q[0] - s / 2)), y = q[1] - 50
      c.beginPath(); c.roundRect(x, y, s, 32, 16); c.fillStyle = K.linia; c.fill()
      c.fillStyle = K.papier; c.textBaseline = 'middle'; c.fillText(this.podpis.t, x + 12, y + 16.5)
    }
  }

  /** Gdzie stoją litery odpowiedzi: przy sąsiednich małych państwach rozsuwają się, żeby żadna nie zasłaniała drugiej. */
  private miejscaLiter() {
    const lit = this.akt.filter((f) => this.litery[f.o!.id] && this.widac(f) && this.przod(f.p)).map((f) => ({ f, l: this.litery[f.o!.id], q: [...this.proj(f.p)!] as [number, number] }))
    for (let i = 0; i < 12; i++) for (const a of lit) for (const b of lit) {
      if (a.l >= b.l) continue
      const dx = b.q[0] - a.q[0], dy = b.q[1] - a.q[1], d = Math.hypot(dx, dy), brak = (30 - d) / 2
      if (brak > 0) { const x = d ? dx / d : 0, y = d ? dy / d : 1; a.q[0] -= x * brak; a.q[1] -= y * brak; b.q[0] += x * brak; b.q[1] += y * brak }
    }
    return lit
  }
  /** Prąd morski: linia ze strzałkami w kierunku płynięcia. */
  private prad(f: Cecha, kolor: string, gr: number, alfa: number) {
    const c = this.c, linie = f.g.type === 'LineString' ? [f.g.coordinates] : f.g.type === 'MultiLineString' ? f.g.coordinates : []
    c.globalAlpha = alfa; c.strokeStyle = c.fillStyle = kolor; c.lineWidth = gr
    c.beginPath(); this.path(f.g as GeoPermissibleObjects); c.stroke()
    for (const l of linie) {
      const q = l.map((p) => (this.przod(p as [number, number]) ? this.proj(p as [number, number]) : null)), dl = q.reduce((s, p, i) => s + (i && p && q[i - 1] ? Math.hypot(p[0] - q[i - 1]![0], p[1] - q[i - 1]![1]) : 0), 0)
      // strzałka na końcu i, w długich prądach, co mniej więcej 110 pikseli po drodze
      const co = dl > 160 ? dl / Math.round(dl / 110) : dl, r = 5 + gr * 1.1
      let s = 0, nast = co
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1], b = q[i]
        if (!a || !b) continue
        s += Math.hypot(b[0] - a[0], b[1] - a[1])
        if (s < nast - 0.5 || a[0] === b[0] && a[1] === b[1]) continue
        nast += co
        const k = Math.atan2(b[1] - a[1], b[0] - a[0])
        c.beginPath(); c.moveTo(b[0] + Math.cos(k) * r, b[1] + Math.sin(k) * r); c.lineTo(b[0] + Math.cos(k + 2.45) * r, b[1] + Math.sin(k + 2.45) * r); c.lineTo(b[0] + Math.cos(k - 2.45) * r, b[1] + Math.sin(k - 2.45) * r); c.closePath(); c.fill()
      }
    }
    c.globalAlpha = 1
  }
  private przytnij() { this.rot[1] = Math.max(-88, Math.min(88, this.rot[1])) }
  przybliz(k: number, o: [number, number] = this.srodek()) {
    cancelAnimationFrame(this.anim)
    this.ustaw(); const a = this.proj.invert!(o)
    this.z = Math.max(0.8, Math.min(this.maxZ, this.z * k))
    this.ustaw(); const b = this.proj.invert!(o)
    if (a && b && isFinite(a[0] + b[0]) && this.z > 1.2) {
      const dl = ((b[0] - a[0] + 540) % 360) - 180
      if (Math.abs(dl) < 40) { this.rot[0] += dl; this.rot[1] += b[1] - a[1]; this.przytnij() }
    }
    this.rusza(); this.rysuj()
  }
  private dol(e: PointerEvent) {
    this.cv.setPointerCapture(e.pointerId); cancelAnimationFrame(this.anim)
    this.pt.set(e.pointerId, this.xy(e)); this.start = this.pt.size === 1 ? { t: Date.now(), d: 0 } : null
  }
  private ruch(e: PointerEvent) {
    const a = this.pt.get(e.pointerId)
    if (!a) return
    const b = this.xy(e)
    if (this.pt.size === 1) {
      const s = DEG / this.skala(), d = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (this.start) { this.start.d += d; if (this.start.d < 6) return }
      this.rot[0] += ((b[0] - a[0]) * s) / Math.max(0.35, Math.cos(this.rot[1] * RAD)); this.rot[1] -= (b[1] - a[1]) * s; this.przytnij()
      this.pt.set(e.pointerId, b); this.rusza(); this.rysuj()
    } else {
      const inny = [...this.pt].find((x) => x[0] !== e.pointerId)![1]
      const d0 = Math.hypot(a[0] - inny[0], a[1] - inny[1]), d1 = Math.hypot(b[0] - inny[0], b[1] - inny[1])
      this.pt.set(e.pointerId, b)
      if (d0 > 4) this.przybliz(d1 / d0, [(b[0] + inny[0]) / 2, (b[1] + inny[1]) / 2])
    }
  }
  private gora(e: PointerEvent) {
    const s = this.start
    this.pt.delete(e.pointerId); this.start = null
    if (s && s.d < 9 && Date.now() - s.t < 700) { const t = this.traf(this.xy(e)); this.onTap?.(t[0] ?? null, t) }
  }
  /** Obiekty pod palcem, od najlepiej pasującego (małe przed dużymi). */
  traf(o: [number, number]): Obiekt[] {
    this.ustaw()
    const lit = this.miejscaLiter().map((x) => ({ f: x.f, d: Math.hypot(x.q[0] - o[0], x.q[1] - o[1]) })).sort((a, b) => a.d - b.d)[0]
    if (lit && lit.d < 24) return [lit.f.o!]
    const g = this.proj.invert!(o)
    if (!g || isNaN(g[0])) return []
    const t = this.proj(g)
    if (!t || Math.hypot(t[0] - o[0], t[1] - o[1]) > 3) return []
    const R = this.proj.scale(), A = this.akt.filter((f) => this.widac(f) && (!this.tylko || this.tylko.has(f.o!.id))), blisko: [number, Cecha][] = []
    for (const f of A) {
      let d = 99
      if (f.linia) {
        const idz = (l: Position[]) => {
          let p: [number, number] | null = null
          for (const a of l) {
            if (!this.przod(a as [number, number])) { p = null; continue }
            const q = this.proj(a as [number, number])!
            if (p) d = Math.min(d, odOdcinka(o, p, q))
            p = q
          }
        }
        if (f.g.type === 'LineString') idz(f.g.coordinates); else if (f.g.type === 'MultiLineString') f.g.coordinates.forEach(idz)
      } else if ((f.punkt || Math.sqrt(f.A) * R < 16) && this.przod(f.p)) { const q = this.proj(f.p)!; d = Math.hypot(q[0] - o[0], q[1] - o[1]) }
      if (d < 22) blisko.push([d, f])
    }
    blisko.sort((a, b) => a[0] - b[0])
    // dwie rzeczy tuż obok siebie: liczy się bliższa, z małą tolerancją na grubość palca
    const w = blisko.filter((x) => x[0] <= blisko[0][0] + 5).map((x) => x[1]), pod = [...A].sort((a, b) => a.A - b.A).filter((f) => !f.linia && !f.punkt && geoContains(f.g as GeoPermissibleObjects, g))
    // gdy liczą się tylko wybrane państwa, pierwsze jest to, na którym naprawdę leży palec
    return [...new Set(this.tylko ? [...pod, ...w] : [...w, ...pod])].map((f) => f.o!)
  }
  /** Położenie obiektu na ekranie, w pikselach (do testów i podpowiedzi). */
  gdzie(id: string): [number, number] | null { const f = this.akt.find((x) => x.o!.id === id); if (!f) return null; this.ustaw(); return this.proj(f.p) }

  lecDo(o: Obiekt, min = 1, maks = 9) {
    const f = this.cechaObiektu(o), tlo = this.otoczenie(o)
    const r = Math.max(tlo ? tlo.m * 0.8 : f.punkt ? 0.12 : f.m, 0.012)
    const z = f.linia && f.m > 0.03 ? Math.max(1.4, Math.min(6, 0.6 / f.m)) : 0.42 / Math.sin(Math.min(r, 1.3))
    const cel = f.m > 0.5 && tlo ? tlo.p : o.p
    this.dolec([-cel[0], -cel[1]], Math.max(min, Math.min(maks, z)))
  }
  /** Ustawia widok tak, żeby było widać wszystkie podane obiekty naraz. */
  obejmij(os: Obiekt[], nagle = false, maks = 9) {
    let x = 0, y = 0, h = 0
    for (const { p } of os) { x += Math.cos(p[1] * RAD) * Math.cos(p[0] * RAD); y += Math.cos(p[1] * RAD) * Math.sin(p[0] * RAD); h += Math.sin(p[1] * RAD) }
    const s: [number, number] = [Math.atan2(y, x) * DEG, Math.atan2(h, Math.hypot(x, y)) * DEG]
    const r = Math.max(...os.map((o) => odl(s, o.p))) + 0.13
    this.dolec([-s[0], -s[1]], Math.max(1, Math.min(maks, 0.95 / Math.sin(Math.min(r, 1.4)))), nagle)
  }
  dolec(rot: [number, number], z: number, nagle = false) {
    cancelAnimationFrame(this.anim)
    const a = [...this.rot], z0 = this.z, dl = ((((rot[0] - a[0] + 540) % 360) + 360) % 360) - 180
    const koniec = () => { this.rot = [...rot]; this.z = z; this.przytnij(); this.rysuj() }
    if (nagle || this.spokojnie.matches) return koniec()
    const daleko = Math.min(1, Math.hypot(dl, rot[1] - a[1]) / 90), T = 600 + daleko * 500, t0 = performance.now(), dip = daleko * 0.9
    const krok = (t: number) => {
      const u = Math.max(0, Math.min(1, (t - t0) / T)), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
      this.rot = [a[0] + dl * e, a[1] + (rot[1] - a[1]) * e]
      this.z = Math.exp(Math.log(z0) + (Math.log(z) - Math.log(z0)) * e - Math.sin(Math.PI * e) * dip * Math.log(Math.max(1, Math.min(z0, z))))
      this.rusza()
      if (u < 1) { cancelAnimationFrame(this.raf); this.raf = 0; this.maluj(); this.anim = requestAnimationFrame(krok) } else koniec()
    }
    this.anim = requestAnimationFrame(krok)
  }
}
function odOdcinka(o: [number, number], p: [number, number], q: [number, number]) {
  const x = q[0] - p[0], y = q[1] - p[1], l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((o[0] - p[0]) * x + (o[1] - p[1]) * y) / l)) : 0
  return Math.hypot(o[0] - p[0] - t * x, o[1] - p[1] - t * y)
}
