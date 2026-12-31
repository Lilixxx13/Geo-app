import { useState } from 'react'
import { usunKonto, useKonto, wyloguj, zaloguj, zapiszNaKoncie } from '../konto/konto.ts'
import { usePostep, wyczysc, zapisDziala } from '../nauka/zapis.ts'
import { odmiana } from '../nauka/powtorki.ts'
import { Powrot } from './wspolne.tsx'

type Pytanie = 'usun' | 'wyczysc' | 'wyloguj' | null

export function Konto() {
  const k = useKonto(), { p } = usePostep(), ile = Object.keys(p).length
  const [pytanie, setPytanie] = useState<Pytanie>(null), [zajete, setZajete] = useState(false), [info, setInfo] = useState('')
  const zrob = async (f: () => Promise<string>) => {
    setZajete(true); setInfo('')
    try { setInfo(await f()) } catch { setInfo('Nie udało się. Sprawdź połączenie z internetem i spróbuj ponownie.') }
    setZajete(false)
  }
  const potwierdz = (pyt: string, tak: string, f: () => Promise<string>) => (
    <div className="blad-tresci akapity" role="alertdialog" aria-label={pyt}><p>{pyt}</p><div className="wybor"><button type="button" disabled={zajete} onClick={() => { setPytanie(null); void zrob(f) }}>{tak}</button><button type="button" onClick={() => setPytanie(null)}>Anuluj</button></div></div>
  )
  return (
    <main className="kolumna">
      <header className="naglowek"><Powrot /><h1>Konto</h1></header>
      <div className="akapity">
        {k.stan === 'brak' && <p>Postęp zapisuje się na tym urządzeniu, w tej przeglądarce. Logowanie przez Google nie jest jeszcze podłączone.</p>}
        {k.stan === 'wczytuje' && <p className="cicho">Sprawdzam, czy jesteś na koncie…</p>}
        {k.stan === 'wylogowany' && <><p>Po zalogowaniu ten sam postęp będzie na iPadzie, telefonie i komputerze. To, co już jest na tym urządzeniu, dołączy do konta.</p><button className="guzik od-lewej" type="button" onClick={() => void zaloguj()}>Zaloguj przez Google</button></>}
        {k.stan === 'zalogowany' && (
          <>
            <p>Konto: <strong>{k.email}</strong></p>
            <p role="status">{k.zapis === 'zapisuje' ? 'Zapisuję postęp na koncie…' : k.zapis === 'zapisane' ? 'Postęp jest zapisany na koncie.' : 'Nie udało się zapisać postępu na koncie. Jest bezpieczny na tym urządzeniu i spróbuję jeszcze raz.'}</p>
            <div className="wybor">
              {k.zapis === 'blad' && <button type="button" onClick={() => void zapiszNaKoncie()}>Zapisz teraz</button>}
              <button type="button" disabled={zajete} onClick={() => void zrob(async () => { if (await wyloguj()) return ''; setPytanie('wyloguj'); return '' })}>Wyloguj</button>
            </div>
          </>
        )}
        {k.blad && <p className="uwaga" role="alert">{k.blad}</p>}
        {pytanie === 'wyloguj' && potwierdz('Ostatnie odpowiedzi nie zapisały się na koncie. Jeśli teraz się wylogujesz, przepadną.', 'Wyloguj mimo to', async () => { await wyloguj(true); return '' })}
        <p className="cicho">{ile ? `Na tym urządzeniu: ${odmiana(ile, 'rzecz', 'rzeczy', 'rzeczy')} w nauce.` : 'Na tym urządzeniu nie ma jeszcze postępu.'}{!zapisDziala && ' Uwaga: ta przeglądarka nie pozwala nic zapisać (tryb prywatny?).'}</p>
        {info && <p className="uwaga" role="status">{info}</p>}
      </div>
      {(ile > 0 || k.stan === 'zalogowany') && (
        <section className="akapity">
          <h2>Usuwanie danych</h2>
          {k.stan === 'zalogowany'
            ? pytanie === 'usun' ? potwierdz('Usunę konto i cały postęp, na serwerze i na tym urządzeniu. Tego nie da się cofnąć.', 'Usuń na zawsze', async () => ((await usunKonto()) ? 'Konto i postęp zostały usunięte.' : 'Nie udało się usunąć konta. Spróbuj ponownie.'))
              : <><p>Możesz usunąć konto razem z całym zapisanym postępem.</p><button className="guzik pusty maly od-lewej" type="button" onClick={() => setPytanie('usun')}>Usuń konto i postęp</button></>
            : pytanie === 'wyczysc' ? potwierdz('Usunę cały postęp z tego urządzenia. Tego nie da się cofnąć.', 'Usuń postęp', async () => { wyczysc(); return 'Postęp został usunięty.' })
              : <button className="guzik pusty maly od-lewej" type="button" onClick={() => setPytanie('wyczysc')}>Usuń postęp z tego urządzenia</button>}
        </section>
      )}
      <section className="akapity">
        <h2>Co jest zapisywane</h2>
        <p>Zapisują się tylko odpowiedzi: co umiesz, co się myli i kiedy ma wrócić powtórka. Na koncie dochodzi adres e-mail z Google, potrzebny do logowania.</p>
        <p>Jeśli włączona jest ocena przez AI, treść uzasadnienia trafia do firmy Anthropic, bez Twojego imienia i adresu. Nie wpisuj tam prywatnych rzeczy.</p>
        <p><a href="#/zrodla">Źródła map i zdjęć</a></p>
      </section>
    </main>
  )
}
