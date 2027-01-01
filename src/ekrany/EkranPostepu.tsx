import { dzienMatury, numerDnia, odmiana } from '../nauka/powtorki.ts'
import { usePostep } from '../nauka/zapis.ts'
import { poId as skalaPoId } from '../skaly/dane.ts'
import { BladMapy, Powrot, policzDzialy, useMapa } from './wspolne.tsx'

const DNI = ['nd.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.']

export function EkranPostepu() {
  const { mapa, blad, ponow } = useMapa(), { p, m, dni } = usePostep()
  if (!mapa) return <main className="kolumna"><header className="naglowek"><Powrot /><h1>Postęp</h1></header>{blad ? <BladMapy ponow={ponow} /> : <p className="cicho">Wczytuję…</p>}</main>
  const dzialy = policzDzialy(mapa, p), znane = new Set(dzialy.flatMap((d) => d.ids)), dzis = numerDnia()
  const suma = (k: 'umie' | 'wTrakcie') => dzialy.reduce((s, d) => s + d[k], 0), ruszone = suma('umie') + suma('wTrakcie')
  const proc = (a: number, b: number) => (a / b) * 100 + '%'
  const pary = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, ile]) => {
    const [z, a, b] = k.split('|'), skaly = z === 'skaly', miejsca = z === 'miejsca'
    const na = (x: string) => (skaly ? skalaPoId.get(x)?.n : miejsca ? x : mapa.poId.get(`${z}:${x}`)?.n)
    return { k, a: na(a), b: na(b), ile, naMapie: !skaly && !miejsca }
  }).filter((x) => x.a && x.b).slice(0, 6)
  const plan = Array.from({ length: 7 }, (_, i) => Object.entries(p).filter(([id, w]) => znane.has(id) && (i ? w.d === dzis + i : w.d <= dzis)).length)
  const naj = Math.max(1, ...plan), dzTyg = new Date().getDay(), odpDzis = dni[dzis] ?? 0
  return (
    <main className="kolumna">
      <header className="naglowek"><Powrot /><h1>{ruszone ? `Umiesz już ${suma('umie')} z ${znane.size}` : 'Tu zobaczysz swój postęp'}</h1></header>
      {!ruszone && <div className="akapity"><p>Odpowiedz na kilka pytań, a pokażę, co już umiesz, co się myli i ile powtórek czeka w najbliższych dniach.</p><a className="guzik od-lewej" href="#/mapa/E/panstwa">Zacznij od państw Europy</a></div>}
      <section>
        <div className="legenda" aria-hidden="true"><span><i style={{ background: '#1b1916' }} />umiesz</span><span><i style={{ background: '#ff8a5c' }} />w trakcie nauki</span><span><i style={{ background: '#e3d7bd' }} />jeszcze nie było</span></div>
        {dzialy.map((d) => (
          <a className="wiersz" key={d.n} href={d.href}>
            <span>{d.n}</span>
            <span className="pas" role="img" aria-label={`umiesz ${d.umie}, w trakcie nauki ${d.wTrakcie}, razem ${d.ids.length}`}><span style={{ width: proc(d.umie, d.ids.length), background: '#1b1916' }} /><span style={{ width: proc(d.wTrakcie, d.ids.length), background: '#ff8a5c' }} /></span>
            <span>{d.umie} / {d.ids.length}</span>
          </a>
        ))}
        <p className="cicho" style={{ paddingTop: 10 }}>„Umiesz” znaczy: dobra odpowiedź w trzech różnych terminach powtórek.</p>
      </section>
      {ruszone > 0 && (
        <div className="dwie">
          <section>
            <h2>Najczęściej się mylą</h2>
            {pary.length ? <ul className="pary">{pary.map((x) => <li key={x.k}><span>{x.a} i {x.b}</span><span>{x.ile === 1 ? 'pomylone raz' : `pomylone ${x.ile} razy`}</span></li>)}</ul> : <p className="cicho">Na razie nic się nie myli.</p>}
            {pary.some((x) => x.naMapie) && <a className="guzik od-lewej" href="#/powtorka/trudne">Przećwicz tylko te</a>}
          </section>
          <section>
            <h2>Powtórki w najbliższych dniach</h2>
            <div className="dni">{plan.map((v, i) => <div key={i}><b>{v}</b><i aria-hidden="true" style={{ height: v ? Math.max(4, Math.round((v / naj) * 92)) : 2 }} /><small>{i ? DNI[(dzTyg + i) % 7] : 'dziś'}</small></div>)}</div>
            <p className="cicho">{odpDzis ? `Dzisiaj: ${odmiana(odpDzis, 'odpowiedź', 'odpowiedzi', 'odpowiedzi')}.` : 'Dzisiaj jeszcze bez odpowiedzi.'}{dzienMatury > dzis ? ` Do matury ${odmiana(dzienMatury - dzis, 'dzień', 'dni', 'dni')}.` : ''}</p>
          </section>
        </div>
      )}
    </main>
  )
}
