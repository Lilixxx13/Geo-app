import type { Kryterium } from './ocena.ts'
import zdjecia from './zdjecia.json' with { type: 'json' }

export type Grupa = 'glebinowa' | 'wylewna' | 'okruchowa' | 'organiczna' | 'chemiczna' | 'przeobrazona' | 'mineral'
/** zdjecie: rozpoznaj po wyglądzie, cechy: rozpoznaj po opisie, geneza: opisz, jak powstaje */
export type Tryb = 'zdjecie' | 'cechy' | 'geneza'
/** tlo: kolor tła okazu, wtedy zdjęcie widać w całości; bez niego zdjęcie wypełnia panel */
export interface Zdjecie { przyciete?: boolean; tlo?: string; plik: string; autor: string; licencja: string; licencjaUrl: string; zrodlo: string }
export interface Skala {
  id: string
  n: string
  a: string[]
  g: Grupa
  /** twardość w skali Mohsa (minerały) */
  tw?: number
  opis: [string, string][]
  cechy: Kryterium[]
  /** wzorcowe uzasadnienie po cechach */
  wz: string
  /** jak powstaje */
  gen: Kryterium[]
  genWz: string
  bledy: Kryterium[]
  genBledy: Kryterium[]
}
export const NAZWY_GRUP: Record<Grupa, string> = {
  glebinowa: 'skała magmowa głębinowa', wylewna: 'skała magmowa wylewna', okruchowa: 'skała osadowa okruchowa', organiczna: 'skała osadowa organiczna',
  chemiczna: 'skała osadowa chemiczna', przeobrazona: 'skała przeobrażona', mineral: 'minerał',
}
const k = (t: string, ...wz: string[]): Kryterium => ({ t, wz })

// kryteria wspólne dla wielu skał
const JAWNO = k('Struktura jawnokrystaliczna: ziarna minerałów widać gołym okiem', 'jawnokryst', 'pelnokryst', 'gruboziarn', 'gruboziarnist', 'krysztal|ziarn|mineral widoczn|widac|goly|golym|duz|rozrozn|wyrazn', 'krystaliczn widoczn|golym|duz')
const BEZLAD = k('Ziarna ułożone bezładnie, bez warstw i smug', 'bezlad', 'chaotyczn', 'bezkierunk', 'przypadkow', '!warstw|!smug|!ulozon|!uporzadk|!kierunk|!lupkow')
const SKRYTO = k('Struktura skrytokrystaliczna: ziaren nie widać gołym okiem', 'skrytokryst', 'afanit', 'drobnokryst', 'drobnoziarn', 'krysztal|ziarn|mineral !widac|!widoczn|!golym|niewidoczn|drobn|mikroskop|malutk|bardzo', '!widac|!widoczn krysztal|ziarn|mineral|!krysztal|!ziarn|!mineral')
const PORFIR = k('Struktura porfirowa: pojedyncze większe kryształy w drobnym tle skalnym', 'porfirow', 'prakryszt', 'fenokryszt', 'duz|wieksz|wyrazn|pojedyncz krysztal|ziarn tle|ciesci|masie|drobn')
const BURZY = k('Burzy się pod wpływem kwasu solnego, bo zawiera węglan wapnia', 'burz', 'kwas reag|pien|musuj|wydziel|babelk|syczy', 'weglan', 'hcl reag|pien|musuj|babelk')
const NIEBURZY = k('Nie burzy się pod wpływem kwasu solnego', '!burz', '!reag', '!kwas', '!pien')
const LUZNA = k('Jest luźna: ziarna nie są ze sobą sklejone', 'luzn', 'sypk', '!spojon|!zespol|!zespoj|!sklej|!scement|!spoiw', 'niespojon', 'przesypuj')
const SPOIWO = k('Okruchy są zlepione spoiwem', 'spoiw', 'scement', 'zlepion', 'sklejon', 'spojon', 'zespol', 'zespoj', 'lepiszcz', 'polaczon', 'cement')
const SZKLISTA = k('Struktura szklista: nie ma kryształów', 'szklist', 'szklo|szkla|szkle', 'szkliw', '!krysztal', '!kryszt')

const GLEB = [k('Magma krzepnie pod powierzchnią Ziemi', 'magm glebok|glab|glebi|pod|wewnatrz|wnetrz|skorup', 'glebinow'), k('Stygnie powoli, więc duże kryształy zdążyły urosnąć', 'powol', 'wolno', 'dlug czas|styg|krzep|zastyg', 'stopniow styg|krzep|zastyg|ochladz', '!szybk')]
const WYLEW = [k('Lawa wydostaje się na powierzchnię Ziemi', 'law', 'magm powierzchn|wyplyw|wylew|wydost|wulkan|erupc', 'wylewn'), k('Zastyga szybko, więc kryształy nie zdążyły urosnąć', 'szybk', 'gwaltown', 'nagl', 'predk', '!zdazy', '!powol')]
const Z_GLEB = [k('To skała głębinowa, więc magma stygła powoli, a nie szybko', 'szybk styg|zastyg|krzep|ochladz|krystaliz'), k('Ta skała nie powstała na powierzchni z lawy', 'law', 'wylewn'), k('To skała magmowa, a nie osadowa ani przeobrażona', 'osadow', 'przeobraz', 'metamorf')]
const Z_WYLEW = [k('To skała wylewna, więc zastygała szybko, a nie powoli', 'powol|wolno styg|zastyg|krzep|ochladz|krystaliz'), k('Ta skała nie powstała głęboko pod ziemią', 'glebinow'), k('To skała magmowa, a nie osadowa ani przeobrażona', 'osadow', 'przeobraz', 'metamorf')]
const Z_OSAD = [k('To skała osadowa, a nie magmowa ani przeobrażona', 'magm', 'law', 'przeobraz', 'metamorf')]
const Z_PRZEOB = [k('To skała przeobrażona: nie zastyga z magmy ani lawy', 'zastyg|krzep|stygn law|magm')]
const Z_JAWNO = k('Ta skała ma strukturę jawnokrystaliczną, a nie skrytokrystaliczną', 'skrytokryst', 'afanit', 'szklist'), Z_WARSTW = k('W tej skale nie ma warstw ani smug, ziarna leżą bezładnie', 'warstwow', 'lupkow', 'gnejsow', 'ma|widac|widoczn warstw|smug')
const Z_SKRYTO = k('Kryształów tej skały nie widać gołym okiem', 'jawnokryst', 'gruboziarn', 'gruboziarnist')
const Z_BURZY = k('Ta skała burzy się z kwasem solnym', 'kwas|hcl !reag|!burz', '!burz'), Z_NIEBURZY = k('Kwas solny nie wywołuje tu burzenia', 'burz', 'kwas|hcl reag|pien|musuj')

const NACISK = k('Działa na nią wysoka temperatura i wysokie ciśnienie', 'temperat', 'cisnien', 'metamorf', 'przeobraz')
const LITYF = k('Okruchy zostają ściśnięte i sklejone spoiwem (diageneza)', 'diagen', 'cement', 'scement', 'zlepi', 'sklej', 'spoiw', 'spaj', 'spojo', 'zespo', 'lityfik', 'scisn', 'sciska', 'scisk', 'sprasow', 'ucisk', 'nacisk')
const NISZCZ = k('Najpierw starsze skały wietrzeją i są niszczone', 'wietrz', 'niszcz', 'eroz', 'rozpad', 'krusz', 'rozdrabn')
const PAROWANIE = [k('Woda morska lub słonego jeziora paruje', 'parow', 'parowan', 'odparow', 'wyparow', 'paruj', 'wysych'), k('Rozpuszczona substancja wytrąca się i osadza na dnie', 'wytrac', 'krystaliz', 'osadz', 'stezen', 'nasycon', 'odklad')]
const ROSLINY = (co: string) => [k('Powstaje ze szczątków roślin', 'roslin', 'drzew', 'torfow', 'las', 'mch', 'mech'), k('Szczątki rozkładają się bez dostępu tlenu, na przykład na podmokłym terenie', '!tlen|!powietrz', 'beztlen', 'bagn', 'bagien', 'podmokl', 'torfowisk', 'wod')].concat(co ? [k(co, 'weglen', 'uwegl', 'cisnien', 'temperat', 'przykry', 'nacisk', 'zasypan', 'ucisk', 'sprasow')] : [])
const MORSKIE = [k('Powstaje na dnie morza ze szkieletów i muszli organizmów', 'muszl', 'szkielet', 'skorup', 'organizm', 'korali', 'koral', 'kokolit', 'plankton', 'szczatk', 'otwornic', 'amonit'), k('Szczątki gromadzą się na dnie zbiornika i ulegają scementowaniu', 'morz', 'morsk', 'dni|dno', 'ocean', 'zbiornik')]

const skala = (id: string, n: string, a: string[], g: Grupa, opis: [string, string][], cechy: Kryterium[], wz: string, gen: Kryterium[], genWz: string, bledy: Kryterium[], genBledy: Kryterium[], tw?: number): Skala => ({ id, n, a, g, opis, cechy, wz, gen, genWz, bledy, genBledy, tw })
const wys = (x: string): [string, string] => ['W Polsce', x]

export const SKALY: Skala[] = [
  skala('granit', 'Granit', [], 'glebinowa', [['Struktura', 'jawnokrystaliczna, ziarna podobnej wielkości'], ['Ułożenie ziaren', 'bezładne'], ['Skład', 'kwarc, skalenie, łyszczyki'], ['Barwa', 'od szarej po różową'], wys('Karkonosze, Tatry Wysokie, okolice Strzegomia')],
    [JAWNO, k('Widać kwarc, skalenie i ciemny łyszczyk (biotyt)', 'kwarc skalen|skalen|lyszczyk|biotyt|mik|ortoklaz', 'skalen lyszczyk|biotyt|mik', 'roznych|rozne|kilka|kilku mineral', 'jasn|rozow|bial|szar czarn|ciemn'), BEZLAD],
    'Skała ma strukturę jawnokrystaliczną: gołym okiem widać ziarna kwarcu, skaleni i ciemnych łyszczyków. Ziarna są ułożone bezładnie, bez warstw.', GLEB, 'Magma krzepła głęboko pod powierzchnią Ziemi. Stygła powoli, dlatego kryształy zdążyły urosnąć.', [Z_JAWNO, Z_WARSTW, Z_NIEBURZY], Z_GLEB),
  skala('sjenit', 'Sjenit', [], 'glebinowa', [['Struktura', 'jawnokrystaliczna'], ['Ułożenie ziaren', 'bezładne'], ['Skład', 'głównie różowe skalenie i ciemne amfibole, kwarcu brak albo prawie brak'], ['Barwa', 'różowoszara, czerwonawa'], wys('okolice Niemczy na Dolnym Śląsku')],
    [JAWNO, k('Nie zawiera kwarcu albo ma go bardzo mało', '!kwarc', 'kwarc malo|niewiel|prawie|sladow'), k('Dużo skaleni i ciemnych amfiboli', 'skalen', 'amfibol', 'hornblend', 'ortoklaz')],
    'Skała ma strukturę jawnokrystaliczną. Zawiera głównie skalenie i ciemne amfibole. Od granitu różni się tym, że nie ma w niej kwarcu.', GLEB, 'Magma uboga w krzemionkę krzepła pod powierzchnią Ziemi. Stygła powoli, dlatego kryształy zdążyły urosnąć.', [Z_JAWNO, Z_WARSTW, Z_NIEBURZY], Z_GLEB),
  skala('dioryt', 'Dioryt', [], 'glebinowa', [['Struktura', 'jawnokrystaliczna'], ['Skład', 'białe plagioklazy i czarne amfibole, kwarcu mało lub brak'], ['Barwa', 'szara, w czarno-białe kropki'], ['Ułożenie ziaren', 'bezładne']],
    [JAWNO, k('Czarno-biały wygląd: jasne plagioklazy i ciemne amfibole', 'plagioklaz', 'amfibol', 'hornblend', 'czarn bial', 'jasn ciemn', 'pieprz', 'skalen ciemn|czarn'), BEZLAD],
    'Skała ma strukturę jawnokrystaliczną. Widać jasne plagioklazy wymieszane z ciemnymi amfibolami, a ziarna leżą bezładnie.', GLEB, 'Magma krzepła głęboko pod powierzchnią Ziemi. Stygła powoli, dlatego kryształy są duże.', [Z_JAWNO, Z_WARSTW, Z_NIEBURZY], Z_GLEB),
  skala('gabro', 'Gabro', ['gabbro'], 'glebinowa', [['Struktura', 'jawnokrystaliczna, często gruboziarnista'], ['Skład', 'plagioklazy i pirokseny, bez kwarcu'], ['Barwa', 'ciemnoszara do czarnej'], ['Ciężar', 'ciężka'], wys('Masyw Ślęży, okolice Nowej Rudy')],
    [JAWNO, k('Ciemna barwa, bo ma dużo piroksenów', 'ciemn', 'czarn', 'piroksen'), k('Nie zawiera kwarcu', '!kwarc'), k('Zawiera plagioklazy', 'plagioklaz', 'skalen')],
    'Skała jest ciemna i ma strukturę jawnokrystaliczną. Zbudowana jest z piroksenów i plagioklazów, nie zawiera kwarcu.', GLEB, 'Zasadowa magma krzepła głęboko pod powierzchnią Ziemi. Stygła powoli, dlatego kryształy są duże.', [Z_JAWNO, Z_WARSTW, Z_NIEBURZY], Z_GLEB),
  skala('bazalt', 'Bazalt', [], 'wylewna', [['Struktura', 'skrytokrystaliczna, ziaren nie widać gołym okiem'], ['Barwa', 'czarna lub ciemnoszara'], ['Budowa', 'zbita, czasem z pęcherzykami po gazach'], ['W terenie', 'pęka na wielokątne słupy'], wys('Góra Świętej Anny, Wilcza Góra koło Złotoryi, Ostrzyca')],
    [SKRYTO, k('Czarna lub ciemnoszara barwa', 'czarn', 'ciemn'), k('Pęka na słupy (cios słupowy)', 'slup', 'cios', 'kolumn', 'wielokat', 'szesciokat')],
    'Skała jest czarna i ma strukturę skrytokrystaliczną, więc ziaren nie widać gołym okiem. W odsłonięciu tworzy wielokątne słupy.', WYLEW, 'Lawa wypłynęła na powierzchnię Ziemi. Zastygła szybko, dlatego kryształy są bardzo małe.', [Z_SKRYTO, Z_NIEBURZY], Z_WYLEW),
  skala('andezyt', 'Andezyt', [], 'wylewna', [['Struktura', 'porfirowa: jasne i ciemne kryształy w szarym tle'], ['Barwa', 'szara'], ['Skład', 'plagioklazy, amfibole, pirokseny'], wys('Pieniny: góra Wżar i Jarmuta')],
    [PORFIR, k('Szara barwa tła', 'szar'), k('Widać kryształy plagioklazów lub amfiboli', 'plagioklaz', 'amfibol', 'hornblend', 'skalen')],
    'Skała ma strukturę porfirową: w szarym, drobnym tle tkwią większe kryształy plagioklazów i amfiboli.', WYLEW, 'Lawa wydostała się na powierzchnię lub zatrzymała tuż pod nią. Zastygła szybko, a duże kryształy powstały wcześniej, jeszcze w głębi.', [Z_NIEBURZY], [Z_WYLEW[2]]),
  skala('porfir', 'Porfir', ['ryolit', 'porfir kwarcowy'], 'wylewna', [['Struktura', 'porfirowa: duże kryształy w drobnym tle'], ['Barwa', 'czerwonobrunatna, fioletowawa'], ['Skład', 'skalenie i kwarc'], wys('okolice Krzeszowic (Miękinia, Zalas), Góry Kamienne')],
    [PORFIR, k('Czerwonawa lub brunatna barwa', 'czerwon', 'brunat', 'brazow', 'rozow', 'fiolet'), k('Większe kryształy to skalenie i kwarc', 'skalen', 'kwarc')],
    'Skała ma strukturę porfirową: w drobnym, czerwonobrunatnym tle widać pojedyncze większe kryształy skaleni i kwarcu.', [k('Duże kryształy zaczęły rosnąć powoli w głębi', 'powol', 'wolno', 'gleb', 'glab', 'najpierw'), k('Reszta lawy zastygła szybko na powierzchni', 'szybk', 'powierzchn', 'law', 'gwaltown')], 'Najpierw w głębi powoli wyrosły duże kryształy. Potem lawa wydostała się na powierzchnię i reszta zastygła szybko.', [Z_NIEBURZY], [Z_WYLEW[2]]),
  skala('pumeks', 'Pumeks', [], 'wylewna', [['Budowa', 'gąbczasta, pełna dziurek'], ['Ciężar', 'bardzo lekka, pływa po wodzie'], ['Struktura', 'szklista'], ['Barwa', 'jasnoszara, biaława']],
    [k('Bardzo porowata, pełna pęcherzyków', 'porowat', 'pecherz', 'dziur', 'gabczast', 'otwor', 'por|pory|porow'), k('Bardzo lekka, pływa po wodzie', 'lekk', 'plywa', 'unosi', 'gestos'), k('Jasna barwa', 'jasn', 'bial', 'szar')],
    'Skała jest jasna, bardzo porowata i tak lekka, że pływa po wodzie.', [k('Powstaje z lawy silnie nasyconej gazami podczas wybuchu wulkanu', 'gaz', 'wybuch', 'erupc', 'eksploz', 'spienion'), WYLEW[1]], 'Podczas wybuchu wulkanu z lawy gwałtownie uchodzą gazy i ją spieniają. Lawa zastyga tak szybko, że pęcherzyki zostają w skale.', [k('Pumeks jest lekki, a nie ciężki', 'ciezk'), Z_NIEBURZY], Z_WYLEW),
  skala('obsydian', 'Obsydian', ['szkło wulkaniczne'], 'wylewna', [['Struktura', 'szklista, bez kryształów'], ['Połysk', 'szklisty'], ['Przełam', 'muszlowy, o ostrych krawędziach'], ['Barwa', 'najczęściej czarna']],
    [SZKLISTA, k('Przełam muszlowy i ostre krawędzie', 'muszlow', 'ostr', 'przelam'), k('Czarna barwa i silny połysk', 'czarn', 'polysk', 'blyszcz')],
    'Skała ma strukturę szklistą, bez kryształów. Jest czarna, błyszczy i pęka z przełamem muszlowym o ostrych krawędziach.', WYLEW, 'Lawa bogata w krzemionkę wydostała się na powierzchnię. Zastygła tak szybko, że kryształy nie zdążyły powstać.', [k('W obsydianie nie ma kryształów', 'jawnokryst', 'gruboziarn'), Z_NIEBURZY], Z_WYLEW),
  skala('tuf', 'Tuf wulkaniczny', ['tuf'], 'wylewna', [['Budowa', 'porowata, dość miękka, lekka'], ['Skład', 'sklejony popiół i okruchy wyrzucone przez wulkan'], ['Barwa', 'jasna: szara, żółtawa, różowa'], wys('Filipowice koło Krzeszowic')],
    [k('Składa się z popiołu i okruchów wulkanicznych', 'popiol', 'piroklast', 'okruch', 'wulkaniczn'), k('Jest porowata i lekka', 'porowat', 'lekk', 'por|pory'), k('Jest dość miękka', 'miekk', 'krucha|kruch', 'latwo')],
    'Skała jest lekka i porowata. Widać w niej popiół z okruchami wulkanicznymi, dość miękka.', [k('Wulkan wyrzuca popiół i okruchy', 'popiol', 'wybuch', 'erupc', 'wyrzuc', 'piroklast'), k('Materiał opada, gromadzi się i zostaje scementowany', 'opad', 'osadz', 'osiad', 'cement', 'scement', 'zlepi', 'sklej', 'nagromadz')], 'Podczas erupcji wulkan wyrzuca popiół i okruchy skał. Materiał opada na ziemię, a potem zostaje scementowany.', [], [k('Tuf nie powstaje z płynnej lawy, tylko z popiołu', 'zastyg|krzepn law|magm')]),

  skala('zwir', 'Żwir', [], 'okruchowa', [['Wielkość okruchów', 'ponad 2 mm'], ['Kształt okruchów', 'zaokrąglone, obtoczone'], ['Spoistość', 'luźna'], ['Gdzie', 'koryta rzek, plaże, osady wód polodowcowych']],
    [k('Okruchy są większe niż 2 mm', 'duz', 'wieksz', '2 mm', 'gruboziarn', 'grub', 'kamyk'), k('Okruchy są obtoczone', 'obtoczon', 'zaokraglon', 'okragl', 'otoczak', 'gladk'), LUZNA],
    'Okruchy są większe niż 2 mm i zaokrąglone. Skała jest luźna, bo okruchy nie są sklejone spoiwem.', [NISZCZ, k('Woda niesie okruchy, obtacza je i odkłada', 'rzek', 'woda|wody|wode', 'transport', 'obtacz', 'niesion', 'fal', 'lodow', 'przenos', 'przenosz')], 'Starsze skały wietrzeją i rozpadają się na okruchy. Rzeka niesie je, obtacza i odkłada tam, gdzie płynie wolniej.', [k('Żwir jest luźny, a sklejony nazywa się zlepieńcem', 'spoiw|scement|zlepion|sklejon')], Z_OSAD),
  skala('piasek', 'Piasek', [], 'okruchowa', [['Wielkość ziaren', 'od około 0,1 do 2 mm'], ['Skład', 'głównie kwarc'], ['Spoistość', 'luźna, przesypuje się'], ['Gdzie', 'plaże, wydmy, koryta rzek']],
    [k('Ziarna mają od około 0,1 do 2 mm', 'mm', 'drobn', 'mal ziarn', 'male|malych ziarn', 'ziarenk', 'ziarn'), LUZNA, k('Składa się głównie z kwarcu', 'kwarc')],
    'Skała składa się z drobnych ziaren, głównie kwarcu, mniejszych niż 2 mm. Jest luźna i się przesypuje.', [NISZCZ, k('Woda, wiatr lub lądolód przenoszą ziarna i je odkładają', 'rzek', 'wiatr', 'woda|wody|wode', 'fal', 'lodow', 'ladolod', 'transport', 'przenos', 'przenosz')], 'Starsze skały wietrzeją i kruszą się. Woda i wiatr przenoszą ziarna, a potem je odkładają.', [k('Piasek jest luźny, a sklejony nazywa się piaskowcem', 'spoiw|scement|zlepion|sklejon'), Z_NIEBURZY], Z_OSAD),
  skala('zlepieniec', 'Zlepieniec', ['konglomerat'], 'okruchowa', [['Wielkość okruchów', 'ponad 2 mm'], ['Kształt okruchów', 'zaokrąglone otoczaki'], ['Spoistość', 'okruchy sklejone spoiwem'], ['Wygląd', 'przypomina beton'], wys('Góry Świętokrzyskie (Zygmuntówka), Karpaty')],
    [k('Widać duże okruchy, większe niż 2 mm', 'duz', 'wieksz', '2 mm', 'grub', 'zwir', 'kamyk', 'otoczak'), k('Okruchy są zaokrąglone', 'obtoczon', 'zaokraglon', 'okragl', 'otoczak'), SPOIWO],
    'Widać duże, zaokrąglone okruchy różnych skał, które są zlepione spoiwem.', [k('Woda obtacza okruchy skał i odkłada żwir', 'rzek', 'woda|wody|wode', 'obtacz', 'zwir', 'transport', 'fal', 'przenos', 'przenosz'), LITYF], 'Rzeka niesie okruchy skał, obtacza je i odkłada jako żwir. Potem osad zostaje ściśnięty i scementowany spoiwem.', [k('Okruchy zlepieńca są sklejone, a nie luźne', 'luzn', 'sypk')], Z_OSAD),
  skala('piaskowiec', 'Piaskowiec', [], 'okruchowa', [['Wielkość ziaren', 'od około 0,1 do 2 mm'], ['Spoistość', 'ziarna sklejone spoiwem'], ['Skład', 'głównie kwarc'], ['W dotyku', 'szorstka jak papier ścierny'], wys('Góry Stołowe, Beskidy, Góry Świętokrzyskie')],
    [k('Widać drobne ziarna piasku, mniejsze niż 2 mm', 'ziarn piask|kwarc|drobn|mal|mm|widoczn|widac', 'ziarenk', 'piasek|piasku', 'drobnoziarn', 'srednioziarn'), SPOIWO, k('Składa się głównie z kwarcu', 'kwarc'), k('Bywa warstwowana', 'warstw', 'lawic')],
    'Widać drobne ziarna piasku, głównie kwarcu, które są sklejone spoiwem.', [k('Woda lub wiatr odkłada piasek', 'piasek|piasku|piask', 'ziarn'), LITYF], 'Woda lub wiatr odkłada warstwy piasku. Kolejne osady ściskają je, a spoiwo cementuje ziarna w twardą skałę.', [k('Ziarna piaskowca są sklejone, a nie luźne', 'luzn', 'sypk')], Z_OSAD),
  skala('ilowiec', 'Iłowiec', ['ił', 'iły', 'łupek ilasty', 'mułowiec'], 'okruchowa', [['Wielkość ziaren', 'poniżej 0,01 mm, niewidoczne'], ['Twardość', 'miękka, rysuje ją paznokieć'], ['Budowa', 'często cienko warstwowana'], ['Woda', 'prawie jej nie przepuszcza']],
    [k('Ziarna są tak małe, że ich nie widać', 'drobn', 'mal', '!widac', '!widoczn', 'niewidoczn', 'pyl', 'mikroskop'), k('Jest miękka', 'miekk', 'paznok', 'latwo'), k('Dzieli się na cienkie warstewki', 'warstw', 'warstew', 'plytk', 'cienk'), k('Prawie nie przepuszcza wody', '!przepuszcz', 'nieprzepuszcz')],
    'Ziarna są tak drobne, że ich nie widać. Skała jest miękka i dzieli się na cienkie warstewki.', [k('Najdrobniejsze cząstki opadają na dno spokojnej wody', 'dno|dnie|dna', 'spokojn', 'jezior', 'morz', 'opad', 'zbiornik', 'osadz'), LITYF], 'Najdrobniejsze cząstki opadają na dno spokojnego zbiornika. Kolejne osady ściskają je i zamieniają w skałę.', [], Z_OSAD),
  skala('less', 'Less', ['lessy'], 'okruchowa', [['Wielkość ziaren', 'pył, drobniejszy od piasku'], ['Barwa', 'żółtawa, płowa'], ['W terenie', 'tworzy pionowe ściany i wąwozy'], ['Kwas solny', 'burzy się, bo zawiera węglan wapnia'], wys('Wyżyna Lubelska, okolice Sandomierza, Roztocze')],
    [k('Żółtawa barwa', 'zolt', 'plow', 'bezow'), k('Składa się z pyłu', 'pyl', 'drobn'), k('Tworzy pionowe ściany i wąwozy', 'pionow', 'wawoz', 'scian'), BURZY],
    'Skała jest żółtawa i składa się z drobnego pyłu. W odsłonięciu tworzy pionowe ściany.', [k('Wiatr wywiewa pył i go przenosi', 'wiatr', 'eoliczn', 'wywiew', 'nawian', 'naniesion'), k('Działo się to w zimnym, suchym klimacie na przedpolu lądolodu', 'ladolod', 'lodow', 'zimn', 'peryglac', 'plejstoc', 'zlodowac', 'przedpol')], 'W zimnym, suchym klimacie na przedpolu lądolodu wiatr wywiewał pył. Potem osadzał go grubą warstwą.', [k('Less odłożył wiatr, a nie rzeka ani morze', 'rzeczn', 'morsk')], [...Z_OSAD, k('Less odłożył wiatr, a nie rzeka ani morze', 'rzek', 'morz')]),
  skala('glina', 'Glina lodowcowa', ['glina', 'glina zwałowa', 'glina morenowa'], 'okruchowa', [['Skład', 'wymieszany ił, pył, piasek, żwir i głazy'], ['Wysortowanie', 'brak'], ['Barwa', 'brązowa, szara'], ['W terenie', 'buduje wysoczyzny i wzgórza morenowe']],
    [k('Okruchy różnej wielkości są wymieszane, bez wysortowania', '!wysort|!posort|!segreg|!sortow', 'niewysort', 'rozn wielk|frakcj|rozmiar', 'wymiesz', 'miesza', 'mieszan'), k('W drobnym materiale tkwią kamienie i głazy', 'glaz', 'kamien', 'kamyk', 'zwir', 'otoczak'), k('Nie widać warstw', '!warstw', 'bezlad')],
    'Okruchy różnej wielkości są wymieszane i niewysortowane. W drobnym materiale tkwią kamienie i głazy, nie widać warstw.', [k('Materiał przyniósł lądolód', 'ladolod', 'lodow', 'lodowiec'), k('Osadził go, gdy topniał', 'topn', 'wytop', 'wytap', 'cofa', 'zostaw', 'osadz', 'odklad')], 'Lądolód przyniósł okruchy różnej wielkości. Gdy topniał, zostawił je wymieszane na miejscu.', [k('Glina lodowcowa jest niewysortowana', 'dobrze wysortow')], Z_OSAD),
  skala('wapien', 'Wapień', ['wapień muszlowy', 'wapień rafowy'], 'organiczna', [['Kwas solny', 'silnie się burzy'], ['Barwa', 'biała, kremowa, szara'], ['Budowa', 'zbita, często z muszlami i innymi skamieniałościami'], ['Skład', 'kalcyt'], wys('Wyżyna Krakowsko-Częstochowska, Pieniny, Tatry Zachodnie')],
    [BURZY, k('Widać skamieniałości, na przykład muszle', 'skamien', 'muszl', 'amonit', 'szczatk', 'organizm', 'korali'), k('Jasna barwa', 'jasn', 'bial', 'krem', 'szar'), k('Ulega krasowieniu', 'kras', 'jaskin')],
    'Skała burzy się pod wpływem kwasu solnego, bo zawiera węglan wapnia. Jest jasna i widać w niej muszle.', MORSKIE, 'Na dnie ciepłego, płytkiego morza gromadziły się muszle i szkielety organizmów. Potem osad został scementowany.', [Z_BURZY], Z_OSAD),
  skala('kreda', 'Kreda', ['kreda pisząca'], 'organiczna', [['Barwa', 'biała'], ['Twardość', 'miękka, brudzi palce i zostawia ślad'], ['Kwas solny', 'silnie się burzy'], ['Budowa', 'drobnoziarnista, porowata'], wys('okolice Chełma')],
    [k('Biała barwa', 'bial'), k('Miękka, brudzi palce', 'miekk', 'brudz', 'pisz', 'slad', 'pyl', 'krusz'), BURZY],
    'Skała jest biała, miękka i brudzi palce. Burzy się pod wpływem kwasu solnego.', MORSKIE, 'Na dnie morza gromadziły się mikroskopijne szkielety planktonu zbudowane z węglanu wapnia. Osad został tylko lekko ściśnięty.', [Z_BURZY], Z_OSAD),
  skala('wegiel-kamienny', 'Węgiel kamienny', [], 'organiczna', [['Barwa', 'czarna'], ['Połysk', 'widoczne błyszczące pasemka'], ['Ciężar', 'lekka i krucha'], ['Palność', 'pali się'], wys('Górnośląskie i Lubelskie Zagłębie Węglowe')],
    [k('Czarna barwa', 'czarn'), k('Błyszczy', 'blyszcz', 'polysk', 'lsni'), k('Jest krucha i lekka', 'kruch', 'lekk'), k('Pali się', 'pal', 'spal')],
    'Skała jest czarna, błyszczy, jest krucha i lekka.', ROSLINY('Pod grubą warstwą osadów, w wysokim ciśnieniu i temperaturze, następuje uwęglenie'), 'Szczątki roślin z podmokłych lasów karbonu rozkładały się bez dostępu tlenu. Przykryły je grube osady i w wysokim ciśnieniu nastąpiło uwęglenie.', [k('Węgiel kamienny jest czarny, a brunatny jest węgiel brunatny', 'brunatn', 'brazow')], Z_OSAD),
  skala('wegiel-brunatny', 'Węgiel brunatny', ['lignit'], 'organiczna', [['Barwa', 'brunatna, ciemnobrązowa'], ['Połysk', 'matowa'], ['Budowa', 'często widać strukturę drewna'], ['Palność', 'pali się, ale daje mniej ciepła niż węgiel kamienny'], wys('Bełchatów, okolice Konina, Turów')],
    [k('Brunatna barwa', 'brunat', 'brazow'), k('Jest matowa', 'matow', '!blyszcz', '!polysk'), k('Widać fragmenty drewna', 'drewn', 'drzew', 'roslin', 'wlokn', 'sloj'), k('Jest krucha i lekka', 'kruch', 'lekk')],
    'Skała jest brunatna i matowa. Widać w niej fragmenty drewna.', ROSLINY('Pod warstwą osadów rozpoczyna się uwęglenie'), 'Szczątki roślin na podmokłym terenie rozkładały się bez dostępu tlenu. Przykryły je młodsze osady i zaczęło się uwęglenie.', [k('Węgiel brunatny jest matowy, a nie błyszczący', 'blyszcz')], Z_OSAD),
  skala('torf', 'Torf', [], 'organiczna', [['Budowa', 'włóknista, gąbczasta, widać resztki roślin'], ['Barwa', 'brązowa do czarnej'], ['Woda', 'chłonie jej bardzo dużo'], wys('Kotlina Biebrzańska, Polesie Lubelskie')],
    [k('Widać nierozłożone resztki roślin', 'roslin', 'wlokn', 'korzen', 'mch', 'mech', 'szczatk'), k('Brązowa barwa', 'braz', 'brunat', 'ciemn', 'czarn'), k('Gąbczasta, chłonie wodę', 'gabcz', 'wod', 'wilgot', 'mokr', 'miekk')],
    'Skała jest brązowa, włóknista i gąbczasta. Widać w niej resztki roślin.', ROSLINY(''), 'Szczątki roślin gromadzą się na podmokłym terenie. Rozkładają się tylko częściowo, bo brakuje tlenu.', [], Z_OSAD),
  skala('sol', 'Sól kamienna', ['halit', 'sól'], 'chemiczna', [['Smak', 'słony'], ['Woda', 'łatwo się w niej rozpuszcza'], ['Łupliwość', 'pęka na sześciany'], ['Barwa', 'bezbarwna, biała, szara, czasem różowa'], ['Twardość', '2 w skali Mohsa'], wys('Wieliczka, Bochnia, Kłodawa')],
    [k('Ma słony smak', 'slon', 'smak'), k('Łatwo rozpuszcza się w wodzie', 'rozpuszcz'), k('Pęka na sześciany', 'szescian', 'kostk', 'lupliw', 'prostopadl')],
    'Skała ma słony smak, rozpuszcza się w wodzie i pęka na sześciany.', PAROWANIE, 'W gorącym klimacie woda morska silnie parowała. Stężenie soli rosło, aż zaczęła się ona wytrącać i osadzać na dnie.', [Z_NIEBURZY], Z_OSAD, 2),
  skala('gips', 'Gips', ['selenit'], 'chemiczna', [['Twardość', '2 w skali Mohsa, rysuje go paznokieć'], ['Barwa', 'bezbarwny, biały, miodowy'], ['Kwas solny', 'nie burzy się'], ['Kryształy', 'często zrośnięte w „jaskółcze ogony”'], wys('Niecka Nidziańska')],
    [k('Twardość 2: rysuje go paznokieć', 'paznok', 'miekk', 'twardosc 2', 'mohs 2'), NIEBURZY, k('Kryształy w kształcie jaskółczych ogonów', 'jaskolcz', 'ogon', 'blizniacz', 'zrosni')],
    'Skała jest miękka, daje się zarysować paznokciem. Nie burzy się pod wpływem kwasu solnego.', PAROWANIE, 'Woda płytkiego, zamkniętego morza parowała. Rozpuszczony siarczan wapnia wytrącał się i osadzał na dnie.', [Z_NIEBURZY], Z_OSAD, 2),
  skala('dolomit', 'Dolomit', [], 'chemiczna', [['Kwas solny', 'na zimno reaguje słabo, wyraźnie dopiero po sproszkowaniu lub podgrzaniu kwasu'], ['Barwa', 'szara, kremowa, żółtawa'], ['Twardość', '3,5–4 w skali Mohsa'], ['Skład', 'węglan wapnia i magnezu'], wys('Tatry Zachodnie, Wyżyna Śląska')],
    [k('Z zimnym kwasem solnym reaguje słabo', 'slab', 'proszk', 'sproszk', 'podgrz', 'goracy|goracym', 'ledwo'), k('Zawiera magnez', 'magnez'), k('Trochę twardsza od wapienia', 'tward')],
    'Z zimnym kwasem solnym skała reaguje słabo, dopiero po sproszkowaniu wyraźnie. Zawiera magnez i jest trochę twardsza od wapienia.', [k('Powstaje z osadu wapiennego na dnie morza', 'wapien', 'morz', 'morsk', 'osad'), k('Magnez z wody zastępuje część wapnia', 'magnez')], 'Na dnie morza odkładał się osad wapienny. Magnez z wody morskiej zastąpił część wapnia.', [k('Dolomit reaguje z zimnym kwasem słabo, silnie burzy się wapień', 'silnie|mocno|gwaltownie burz|reag')], Z_OSAD, 3.5),
  skala('trawertyn', 'Trawertyn', ['martwica wapienna'], 'chemiczna', [['Budowa', 'porowata, z nieregularnymi dziurkami'], ['Kwas solny', 'burzy się'], ['Barwa', 'kremowa, żółtawa, brązowawa'], ['Gdzie', 'przy źródłach i wodospadach']],
    [k('Porowata, z nieregularnymi dziurkami', 'porowat', 'dziur', 'otwor', 'por|pory', 'pustk'), BURZY, k('Jasna, kremowa barwa, często w smugi', 'krem', 'jasn', 'bezow', 'zolt', 'smug', 'warstw')],
    'Skała jest kremowa i porowata, z nieregularnymi dziurkami. Burzy się pod wpływem kwasu solnego.', [k('Tworzy się przy źródłach, z wody bogatej w węglan wapnia', 'zrodl', 'wod', 'wodospad'), k('Węglan wapnia wytrąca się z wody', 'wytrac', 'osadz', 'krystaliz', 'odklad')], 'Woda źródlana zawiera dużo rozpuszczonego węglanu wapnia. Gdy wypływa na powierzchnię, węglan się z niej wytrąca.', [Z_BURZY], Z_OSAD),

  skala('gnejs', 'Gnejs', [], 'przeobrazona', [['Struktura', 'jawnokrystaliczna'], ['Ułożenie ziaren', 'jasne i ciemne smugi na przemian'], ['Skład', 'kwarc, skalenie, łyszczyki (jak granit)'], ['Barwa', 'szara, różowawa'], wys('Góry Sowie, Masyw Śnieżnika, Góry Izerskie')],
    [k('Jasne i ciemne minerały układają się w smugi lub warstewki', 'smug', 'warstw', 'warstew', 'pas|pasy|pasow|pasm', 'lamin', 'gnejsow', 'kierunkow', 'rownolegl', 'naprzemi'), JAWNO, k('Zawiera kwarc, skalenie i łyszczyki', 'kwarc', 'skalen', 'lyszczyk', 'mik')],
    'Ziarna kwarcu, skaleni i łyszczyków widać gołym okiem. Jasne i ciemne minerały układają się w równoległe smugi, czym gnejs różni się od granitu.', [k('Powstaje ze starszej skały, na przykład z granitu', 'granit', 'magmow', 'osadow', 'innych|innej|starsz|istniej'), NACISK], 'Starsza skała, na przykład granit, znalazła się głęboko w skorupie ziemskiej. Pod wpływem wysokiej temperatury i ciśnienia uległa przeobrażeniu.', [k('W gnejsie ziarna układają się w smugi, a nie bezładnie', 'bezlad', 'chaotyczn'), Z_NIEBURZY], [Z_PRZEOB[0]]),
  skala('marmur', 'Marmur', [], 'przeobrazona', [['Kwas solny', 'burzy się'], ['Struktura', 'jawnokrystaliczna, ziarna kalcytu lśnią jak cukier'], ['Barwa', 'biała lub kolorowa, często z żyłkami'], ['Twardość', '3, zarysuje go nóż'], wys('Sławniowice, Masyw Śnieżnika (Biała Marianna)')],
    [BURZY, k('Widać błyszczące ziarna kalcytu', 'kalcyt', 'krystaliczn', 'krysztal', 'ziarn', 'jawnokryst', 'cukr'), k('Ma żyłki lub smugi', 'zylk', 'zyl', 'smug'), k('Można ją wypolerować', 'poler', 'gladk', 'polysk', 'blyszcz')],
    'Skała burzy się pod wpływem kwasu solnego. Widać błyszczące ziarna kalcytu i żyłki innej barwy.', [k('Powstaje z wapienia lub dolomitu', 'wapien', 'wapni', 'dolomit'), NACISK], 'Wapień znalazł się głęboko w skorupie ziemskiej. Pod wpływem wysokiej temperatury i ciśnienia uległ przeobrażeniu w marmur.', [Z_BURZY], [Z_PRZEOB[0]]),
  skala('lupek', 'Łupek łyszczykowy', ['łupek krystaliczny', 'łupek', 'łupek mikowy', 'łupki'], 'przeobrazona', [['Budowa', 'dzieli się na cienkie płytki'], ['Połysk', 'srebrzysty, od łyszczyków'], ['Skład', 'łyszczyki i kwarc'], wys('Sudety, na przykład Góry Izerskie i Masyw Śnieżnika')],
    [k('Dzieli się na cienkie płytki (tekstura łupkowa)', 'plytk', 'lupkow', 'warstw', 'warstew', 'cienk', 'blaszk', 'rozdziel'), k('Srebrzysty połysk', 'polysk', 'blyszcz', 'srebr', 'lsni', 'migoc'), k('Zawiera dużo łyszczyków', 'lyszczyk', 'mik', 'muskowit', 'biotyt')],
    'Skała dzieli się na cienkie płytki i ma srebrzysty połysk, bo zawiera dużo łyszczyków.', [k('Powstaje ze skał ilastych', 'ilast', 'ilow', 'il|ilu|ily|ilow', 'mulow', 'osadow', 'starsz|innej|innych'), NACISK], 'Skały ilaste znalazły się głęboko w skorupie ziemskiej. Pod wpływem temperatury i ciśnienia uległy przeobrażeniu, a blaszki łyszczyków ułożyły się równolegle.', [k('Minerały łupka układają się równolegle, a nie bezładnie', 'bezlad'), Z_NIEBURZY], [Z_PRZEOB[0]]),
  skala('kwarcyt', 'Kwarcyt', [], 'przeobrazona', [['Twardość', 'bardzo duża, rysuje szkło'], ['Skład', 'prawie sam kwarc'], ['Kwas solny', 'nie burzy się'], ['Barwa', 'biała, szara, różowawa'], wys('Góry Świętokrzyskie (gołoborza na Łysej Górze)')],
    [k('Jest bardzo twarda, rysuje szkło', 'tward', 'szklo|szkla', 'odporn'), k('Składa się prawie z samego kwarcu', 'kwarc'), NIEBURZY],
    'Skała jest bardzo twarda i rysuje szkło, bo składa się prawie z samego kwarcu. Nie burzy się pod wpływem kwasu solnego.', [k('Powstaje z piaskowca kwarcowego', 'piaskow', 'piask'), NACISK], 'Piaskowiec kwarcowy znalazł się głęboko w skorupie ziemskiej. Pod wpływem wysokiej temperatury i ciśnienia uległ przeobrażeniu, a ziarna kwarcu się zrosły.', [Z_NIEBURZY], [Z_PRZEOB[0]]),

  skala('kwarc', 'Kwarc', ['kryształ górski'], 'mineral', [['Twardość', '7 w skali Mohsa'], ['Połysk', 'szklisty'], ['Łupliwość', 'brak, przełam muszlowy'], ['Barwa', 'bezbarwny, biały, bywa fioletowy lub różowy'], ['Kwas solny', 'nie burzy się']],
    [k('Twardość 7: rysuje szkło', '7', 'rysuj szkl', 'tward', 'szklo'), k('Brak łupliwości, przełam muszlowy', '!lupliw', 'muszlow'), NIEBURZY, k('Szklisty połysk', 'szklist', 'polysk'), k('Kryształy w kształcie sześciokątnych słupów', 'slup', 'szesciokat', 'szesciobocz')],
    'Minerał ma twardość 7, więc rysuje szkło. Nie burzy się pod wpływem kwasu solnego i nie ma łupliwości, pęka z przełamem muszlowym.', [], '', [Z_NIEBURZY], [], 7),
  skala('ortoklaz', 'Ortoklaz', ['skaleń', 'skaleń potasowy', 'skalenie'], 'mineral', [['Twardość', '6 w skali Mohsa'], ['Barwa', 'różowa, kremowa, biała'], ['Łupliwość', 'dobra, w dwóch kierunkach'], ['Kwas solny', 'nie burzy się'], ['Gdzie', 'nadaje granitom różową barwę']],
    [k('Różowa lub kremowa barwa', 'rozow', 'krem', 'bial', 'lososiow'), k('Łupliwość w dwóch kierunkach', 'lupliw', 'dwoch kierunk', 'plaszczyzn'), k('Twardość 6', '6', 'tward')],
    'Minerał ma różową barwę, twardość 6 i dobrą łupliwość w dwóch kierunkach.', [], '', [Z_NIEBURZY], [], 6),
  skala('muskowit', 'Muskowit', ['mika jasna', 'mika', 'łyszczyk', 'łyszczyk jasny'], 'mineral', [['Łupliwość', 'doskonała, dzieli się na cienkie sprężyste blaszki'], ['Barwa', 'bezbarwny, srebrzysty'], ['Połysk', 'perłowy'], ['Twardość', '2–2,5 w skali Mohsa']],
    [k('Dzieli się na cienkie blaszki', 'blaszk', 'plytk', 'listk', 'lupliw', 'cienk'), k('Jasna, srebrzysta barwa', 'jasn', 'srebr', 'bezbarw', 'przezrocz'), k('Miękki: rysuje go paznokieć', 'miekk', 'paznok', 'tward')],
    'Minerał dzieli się na cienkie, sprężyste blaszki i ma jasną, srebrzystą barwę.', [], '', [k('Muskowit jest jasny, ciemny jest biotyt', 'czarn', 'ciemn')], [], 2.5),
  skala('biotyt', 'Biotyt', ['mika czarna', 'mika ciemna', 'łyszczyk ciemny'], 'mineral', [['Łupliwość', 'doskonała, dzieli się na cienkie blaszki'], ['Barwa', 'czarna, ciemnobrązowa'], ['Połysk', 'szklisty do perłowego'], ['Twardość', '2,5–3 w skali Mohsa']],
    [k('Dzieli się na cienkie blaszki', 'blaszk', 'plytk', 'listk', 'lupliw', 'cienk'), k('Czarna lub ciemnobrązowa barwa', 'czarn', 'ciemn', 'braz'), k('Miękki', 'miekk', 'paznok', 'tward')],
    'Minerał jest czarny i dzieli się na cienkie blaszki. Jest miękki.', [], '', [k('Biotyt jest ciemny, jasny jest muskowit', 'jasn', 'srebr', 'bezbarw')], [], 2.5),
  skala('kalcyt', 'Kalcyt', ['szpat islandzki'], 'mineral', [['Twardość', '3 w skali Mohsa'], ['Kwas solny', 'silnie burzy się na zimno'], ['Łupliwość', 'doskonała, w trzech kierunkach'], ['Barwa', 'bezbarwny, biały lub żółtawy']],
    [BURZY, k('Twardość 3: zarysuje go nóż, paznokieć nie', '3', 'noz', 'miedz', 'paznok', 'tward', 'miekk'), k('Łupliwość w trzech kierunkach, pęka na romboedry', 'lupliw', 'romb', 'trzech kierunk')],
    'Minerał burzy się pod wpływem kwasu solnego i ma twardość 3. Ma doskonałą łupliwość w trzech kierunkach.', [], '', [Z_BURZY], [], 3),
  skala('oliwin', 'Oliwin', ['chryzolit', 'perydot'], 'mineral', [['Barwa', 'oliwkowozielona'], ['Twardość', '6,5–7 w skali Mohsa'], ['Połysk', 'szklisty'], ['Gdzie', 'w bazaltach i skałach płaszcza Ziemi']],
    [k('Zielona, oliwkowa barwa', 'zielon', 'oliwkow'), k('Szklisty połysk', 'szklist', 'polysk'), k('Duża twardość', 'tward', '7'), k('Występuje w bazaltach', 'bazalt', 'plaszcz', 'perydotyt')],
    'Minerał ma oliwkowozieloną barwę i szklisty połysk. Jest twardy i występuje w bazaltach.', [], '', [Z_NIEBURZY], [], 6.5),
  skala('amfibol', 'Amfibol', ['hornblenda', 'amfibole'], 'mineral', [['Barwa', 'czarna, ciemnozielona'], ['Kształt', 'wydłużone słupki i igły'], ['Łupliwość', 'dobra w dwóch kierunkach'], ['Twardość', '5–6 w skali Mohsa'], ['Gdzie', 'w diorytach i sjenitach']],
    [k('Czarna lub ciemnozielona barwa', 'czarn', 'ciemn', 'zielon'), k('Wydłużone słupki', 'slup', 'igl', 'wydluz', 'preci'), k('Łupliwość w dwóch kierunkach', 'lupliw', 'dwoch kierunk')],
    'Minerał ma czarną barwę i tworzy wydłużone słupki. Ma łupliwość w dwóch kierunkach.', [], '', [Z_NIEBURZY], [], 5.5),
  skala('piryt', 'Piryt', ['złoto głupców'], 'mineral', [['Barwa', 'mosiężnożółta'], ['Połysk', 'metaliczny'], ['Kryształy', 'często sześciany z prążkami na ścianach'], ['Rysa', 'czarna'], ['Twardość', '6–6,5 w skali Mohsa']],
    [k('Mosiężnożółta barwa', 'zolt', 'zlot', 'mosiez'), k('Metaliczny połysk', 'metal', 'polysk', 'blyszcz'), k('Kryształy w kształcie sześcianów', 'szescian', 'kostk'), k('Czarna rysa', 'rys')],
    'Minerał ma mosiężnożółtą barwę, metaliczny połysk i kryształy w kształcie sześcianów.', [], '', [], [], 6.5),
]
export const poId = new Map(SKALY.map((s) => [s.id, s]))
export const ZDJECIA = zdjecia as Record<string, Zdjecie[]>
/** Co ma się znaleźć w uzasadnieniu i czego ma w nim nie być. */
export const wymagania = (s: Skala, t: Tryb) => (t === 'geneza' ? { kryteria: s.gen, bledy: s.genBledy, wzor: s.genWz } : { kryteria: s.cechy, bledy: s.bledy, wzor: s.wz })
/** Tyle punktów wystarcza do zaliczenia. */
export const POTRZEBA = 2
