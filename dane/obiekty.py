# -*- coding: utf-8 -*-
"""Lista obiektów do nauki (przepisana z wykazów szkolnych) i skąd wziąć ich kształt.

Zapis źródła kształtu:
  ne:Nazwa          kształt z Natural Earth (regiony albo morza), po polu name_pl lub name; + łączy kilka
  ne[lon,lat]:Nazwa to samo, ale najbliższy podanemu punktowi (gdy nazwa się powtarza)
  ne&w,s,e,n:Nazwa  kształt z Natural Earth przycięty do prostokąta
  wyspa:lon,lat;..  wyspy zawierające podane punkty
  wyspy:w,s,e,n     wszystkie wyspy, których środek leży w prostokącie
  lad:lon lat, ..   obszar narysowany ręcznie i przycięty do lądu
  woda:lon lat, ..  obszar narysowany ręcznie, z którego odcięto ląd
  pasmo km:..       łamana poszerzona o podaną liczbę km (góry, rowy)
  linia:..          łamana (kanały)
  punkt:lon,lat     przylądek
  jez:lon,lat       jezioro zawierające punkt
  jeziora:w,s,e,n   wszystkie jeziora z prostokąta (np. rozdzielone Jezioro Aralskie)
  rzeka:Nazwa,..    odcinki rzeki o podanych nazwach; dopiski po średniku poprawiają błędy danych:
                    bez w,s,e,n (wytnij), odcinek w,s,e,n (dołącz bezimienny), dodaj lon lat,.. (dorysuj)
  kraj:Nazwa        obszar państwa
Gwiazdka przy zestawie nie jest potrzebna: S = wykaz „świat”, E = wykaz „Europa”, P = Polska.
"""
GORY = """
Góry Dynarskie|Dynarskie, Dynaridy|SE|ne:Góry Dynarskie
Sajany||S|ne:Zachodnie Sajany+ŁAŃCUCH GÓRSKI SAJAN WSCHODNI
Góry Koriackie||S|ne:Góry Koriackie
Góry Brooksa||S|ne:Góry Brooksa
Kordyliera de Mérida|Cordillera de Merida, Merida|S|ne:Cordillera de Mérida
Andy||S|ne:Andy
Góry Jabłonowe||S|ne:Góry Jabłonowe
Góry Betyckie|Betyckie|SE|pasmo 42:-5.6 36.5, -4.5 36.95, -3.3 37.1, -2.2 37.5, -1.2 38.0, -0.1 38.65
Góry Kaskadowe||S|ne:Góry Kaskadowe
Góry Wierchojańskie||S|ne:Góry Wierchojańskie
Appalachy||S|ne:Appalachy
Góry Nadbrzeżne|Kordyliera Nadbrzeżna|S|ne:Góry Nadbrzeżne
Góry Pontyjskie||SE|ne:Góry Pontyjskie
Kaukaz||SE|ne:Kaukaz
Pireneje||SE|ne:Pireneje
Karpaty||SE|lad:16.9 48.1, 17.4 49.3, 19 49.85, 21 49.75, 22.9 49.45, 24.7 48.75, 26 47.6, 26.7 46.4, 26.9 45.4, 25.5 45.05, 23.5 44.9, 22.1 44.4, 21.4 45.0, 22.6 45.6, 24 45.75, 25.3 45.85, 25.4 46.6, 24.8 47.3, 23.6 47.7, 22.2 48.5, 21 48.5, 20 48.05, 18.6 48.05
Alpy||SE|ne:Alpy
Apeniny||SE|ne:APENINY
Atlas||S|ne:Atlas
Góry Smocze||S|ne:Góry Smocze
Góry Skandynawskie||SE|ne:Góry Skandynawskie
Sudety||SE|ne:Sudety
Góry Kaledońskie|Kaledońskie, Highlands|SE|pasmo 26:-5.6 56.95, -5.2 57.6, -4.9 58.35
Grampiany|Grampian, Góry Grampian|SE|ne:Grampiany
Góry Pennińskie|Penniny, Pennińskie|SE|pasmo 22:-2.0 53.2, -2.1 54.0, -2.4 54.8
Góry Kambryjskie||SE|ne:Góry Kambryjskie
Ardeny||SE|ne:Ardeny
Wogezy||SE|ne:Wogezy
Harz||SE|ne:Harz
Rodopy||SE|pasmo 32:23.7 41.85, 24.6 41.6, 25.6 41.5
Ural||SE|ne:Ural
Góry Czerskiego||S|ne:Góry Czerskiego
Góry Anadyrskie|Płaskowyż Anadyrski, Anadyrskie|S|pasmo 75:171 67.2, 175 67.4, 178.4 67.5
Ałtaj||S|ne:Ałtaj
Himalaje||S|ne:Himalaje
Kunlun||S|ne:Kunlun
Tienszan|Tien Szan|S|ne:Tienszan
Góry Skaliste||S|ne:Góry Skaliste
Wielkie Góry Wododziałowe|Wododziałowe, Góry Wododziałowe|S|ne:Wielkie Góry Wododziałowe
Góry Południowochińskie||S|ne:Góry Południowochińskie
Góry Iberyjskie|Iberyjskie|E|pasmo 32:-3.4 42.3, -2.5 41.7, -1.5 40.8, -0.7 40.3
Jura||E|ne:Jura
Góry Kantabryjskie||E|ne:Góry Kantabryjskie
Góry Kastylijskie|Kordyliera Centralna, Kastylijskie|E|pasmo 22:-7.5 40.2, -6 40.3, -5 40.35, -4 40.9, -3.1 41.2
Rudawy||E|ne:Rudawy
Sierra Morena||E|ne:Sierra Morena
Góry Świętokrzyskie||EP|pasmo 10:20.35 50.97, 21.3 50.8
"""
WYZYNY = """
Wyżyna Brazylijska||S|ne[-45,-16]:Wyżyna Brazylijska
Wyżyna Gujańska||S|ne[-58,3]:Wyżyna Gujańska
Wyżyna Patagońska|Patagonia|S|ne:Patagonia
Wyżyna Kolorado|Płaskowyż Kolorado|S|ne:Wyżyna Kolorado
Wyżyna Meksykańska||S|ne:Wyżyna Meksykańska
Wielkie Równiny|Prerie|S|ne:Wielkie Równiny
Wyżyna Abisyńska|Etiopska|S|ne:Wyżyna Abisyńska
Wyżyna Wschodnioafrykańska||S|lad:29.5 2, 33 4.5, 36 3, 38 0, 38 -4, 36.5 -8.5, 33.5 -10, 31 -8.5, 29.5 -4
Wyżyna Tybetańska|Tybet|S|ne:Wyżyna Tybetańska
Wyżyna Irańska||S|lad:46 36.5, 49 35.5, 53 35.8, 58 37, 61 35.5, 63 31, 62 28, 57 27.9, 53 29.3, 49.5 32, 46.5 34.5
Wyżyna Środkowosyberyjska||S|ne:Wyżyna Środkowosyberyjska
Masyw Centralny||SE|ne:Masyw Centralny
Wyżyna Środkoworosyjska||SE|ne:Wyżyna Środkoworosyjska
Wyżyna Nadwołżańska||SE|ne:Wyżyna Nadwołżańska
Wyżyna Besarabska||E|lad:27.8 47.6, 28.6 47.4, 28.95 46.9, 28.6 46.4, 28.1 46.6
Wyżyna Białoruska|Grzęda Białoruska|E|lad:24.8 53.2, 26.5 53.2, 28 53.8, 30.3 54.5, 30 55, 27.5 54.7, 25.3 54
Wyżyna Kielecko-Sandomierska|Wyżyna Kielecka, Kielecka|EP|lad:19.95 51.1, 20.9 51.25, 21.75 50.95, 21.7 50.65, 20.7 50.5, 19.95 50.75
Wyżyna Krakowsko-Częstochowska|Jura Krakowsko-Częstochowska|EP|lad:18.95 50.95, 19.3 50.95, 19.6 50.5, 19.95 50.15, 19.7 50.05, 19.3 50.3
Wyżyna Lubelska||EP|lad:21.85 51.35, 22.9 51.4, 23.8 51.15, 24.05 50.8, 23.3 50.7, 22.3 50.85, 21.85 51.0
Wyżyna Małopolska||E|lad:18.95 51.1, 20 51.35, 21.2 51.25, 21.8 50.7, 20.9 50.25, 20.0 50.1, 19.3 50.3
Wyżyna Mołdawska||E|lad:26.5 47.9, 27.4 47.7, 28.1 46.7, 28.0 45.9, 27.3 46.0, 26.9 47
Wyżyna Naddnieprzańska|Nadnieprzańska|E|ne:Wyżyna Naddnieprzańska
Podole|Wyżyna Podolska|E|lad:24.5 49.9, 25.8 50.0, 27.8 49.5, 29.3 48.4, 28.7 48.1, 27 48.5, 25.2 48.9, 24.4 49.4
Wyżyna Siedmiogrodzka|Transylwańska|E|lad:23.4 47.1, 24.6 47.1, 25.3 46.4, 24.9 45.8, 23.7 45.85, 23.3 46.4
Wyżyna Śląska||EP|lad:18.1 50.65, 18.9 50.7, 19.3 50.4, 19.1 50.1, 18.5 50.2, 18.05 50.45
Wałdaj|Wyżyna Wałdajska|E|lad:31.3 56.3, 32.8 56.2, 34.2 57.6, 34.4 58.6, 33.3 58.4, 32.2 57.3
Wyżyna Wołyńska|Wołyń|E|lad:24.0 50.9, 25.5 50.95, 27.2 50.65, 27.2 50.25, 25.5 50.15, 24.0 50.45
"""
NIZINY = """
Wielka Nizina Węgierska|Nizina Węgierska|SE|ne:Wielka Nizina Węgierska
Nizina Czarnomorska||SE|lad:28.5 45.3, 29.5 46.8, 32 47.5, 34 47.3, 35.6 47, 35.3 46, 33 45.7, 31 46, 30 45.2
Nizina Padańska||SE|lad:7.6 44.9, 8.3 45.5, 9.8 45.6, 11.5 45.6, 13.0 46.0, 13.6 45.6, 12.6 44.9, 12.6 44.1, 11.5 44.4, 10 44.8, 8.6 44.8
Nizina Zachodniosyberyjska||S|ne:Nizina Zachodniosyberyjska
Nizina Turańska||S|ne:Nizina Turańska
Nizina Mandżurska||S|ne:Nizina Mandżurska
Nizina Kołymska||S|ne:NIZINA KOŁYMSKA
Nizina Gangesu|Nizina Hindustańska|S|ne:Nizina Hindustańska
Nizina Indusu|Nizina Indu|S|lad:67 24, 69 24, 70.5 27, 72.5 29.5, 74.5 31.8, 73.5 32.8, 71.2 32, 70 29.5, 67.8 27.5, 67.2 25.5
Nizina Chińska||S|ne:Nizina Chińska
Mezopotamia|Nizina Mezopotamska|S|lad:38.2 37.1, 41.5 37.2, 44 35.4, 46 33.4, 48.2 31.2, 48.5 29.9, 47 30.0, 44.3 31.4, 41.6 33.8, 38.6 35.5
Nizina Zatokowa||S|ne&-101,24,-83.5,38:Nizina Atlantycka
Nizina Hudsońska||S|lad:-95 59.2, -92 57.5, -85 55.8, -81.5 53, -79 51.2, -82.5 50.6, -86 52.3, -91 55, -95 57.3
Nizina Atlantycka||S|ne&-83.5,24,-70,42:Nizina Atlantycka
Niziny Wewnętrzne||S|lad:-98 49, -97.5 40, -97 36.5, -91 37.2, -84.5 38.8, -80.5 42.5, -84 46, -90 47.5
Nizina Amazonki||S|ne:Nizina Amazonki
Nizina Orinoko|Llanos|S|ne:Llanos
Nizina La Platy|Nizina Laplacka|S|ne:Gran Chaco+Pampa
Nizina Andaluzyjska||E|lad:-7.2 37.1, -6.3 37.7, -5 37.95, -3.8 38.05, -4.5 37.5, -5.6 36.9, -6.4 36.6
Nizina Angielska||E|lad:-1.4 51.0, -2 51.8, -1.8 52.6, -1.2 53.6, 0.5 53.6, 2.0 52.9, 1.5 51.2, -0.5 51.15
Nizina Francuska||E|lad:-1.6 43.8, -1.6 46, -2.4 47.3, -0.6 48.5, 0.3 49.8, 2.5 51.1, 4 49.8, 4.7 48.6, 3.5 47.2, 1.5 46.5, 0.5 45, 0.3 43.9
Nizina Mazowiecka||EP|lad:19.3 52.5, 20.5 53.1, 21.8 53.1, 22 52.4, 21.7 51.6, 20.5 51.5, 19.5 51.9
Nizina Nadkaspijska||E|ne:Nizina Nadkaspijska
Nizina Niemiecka|Nizina Północnoniemiecka|E|lad:6.9 52.3, 7.0 53.8, 8.6 54.4, 10.8 54.4, 13.5 54.5, 14.3 53, 14.7 51.6, 12.5 51.3, 11.2 52.1, 9 52.4
Nizina Wielkopolska||E|lad:15 52.6, 16.5 52.95, 18.8 52.7, 19.2 51.9, 18.3 51.4, 16.5 51.65, 15.1 52
Nizina Wołoska||E|lad:22.9 44.0, 23.8 44.6, 25.5 44.9, 26.8 45.2, 27.9 45.2, 27.9 44.2, 26.5 44.0, 25 43.7
Nizina Wschodnioeuropejska|Równina Wschodnioeuropejska|E|lad:24 56, 28 60, 33 63, 40 65.5, 50 66, 57 64, 56 58, 55 52, 50 49, 45 48, 40 47, 32 47.5, 27 49, 24 51.5
"""
MORZA = """
Morze Koralowe||S|ne:Morze Koralowe
Morze Arafura||S|ne:Morze Arafura
Morze Timor||S|ne:Morze Timor
Morze Tasmana||S|ne:Morze Tasmana
Morze Karaibskie||S|ne:Morze Karaibskie
Morze Beringa||S|ne:Morze Beringa
Morze Czerwone||S|ne:Morze Czerwone
Morze Czarne||SE|ne:Morze Czarne
Morze Północne||SE|ne:Morze Północne
Morze Śródziemne||SE|ne:Morze Śródziemne
Morze Adriatyckie|Adriatyk|SE|ne:Morze Adriatyckie
Morze Żółte||S|ne:Morze Żółte
Morze Japońskie||S|ne:Morze Japońskie
Morze Ochockie||S|ne:Morze Ochockie
Morze Andamańskie||S|ne:Morze Andamańskie
Morze Południowochińskie||S|ne:Morze Południowochińskie
Morze Arabskie||S|ne:Morze Arabskie
Morze Bałtyckie|Bałtyk|SE|ne:Morze Bałtyckie
Morze Wschodniochińskie||S|ne:Morze Wschodniochińskie
Morze Azowskie||E|ne:Morze Azowskie
Morze Barentsa||E|ne:Morze Barentsa
Morze Białe||E|ne:Morze Białe
Morze Celtyckie||E|woda:-8 51.9, -5.5 51.7, -5.5 50.1, -5.8 49.0, -9 48.3, -10.6 50.4, -9.6 51.6
Morze Egejskie||E|ne:Morze Egejskie
Morze Irlandzkie||E|ne:Morze Irlandzkie
Morze Jońskie||E|ne:Morze Jońskie
Morze Karskie||E|ne:Morze Karskie
Morze Kreteńskie||E|ne:Morze Kreteńskie
Morze Liguryjskie||E|ne:Morze Liguryjskie
Morze Marmara||E|ne:Morze Marmara
Morze Norweskie||E|ne:Morze Norweskie
Morze Tyrreńskie||E|ne:Morze Tyrreńskie
"""
WYSPY = """
Nowa Kaledonia||S|wyspa:165.5,-21.3
Sokotra||S|wyspa:53.9,12.5
Falklandy|Malwiny|S|wyspy:-61.6,-52.6,-57.6,-50.9
Tajwan||S|wyspa:121,23.7
Ziemia Baffina||S|wyspa:-70,68
Bermudy||S|wyspy:-65,32.1,-64.5,32.5
Galapagos||S|wyspy:-92,-1.6,-89,0.8
Tasmania||S|wyspa:146.5,-42
Maskareny||S|wyspa:55.5,-21.1;57.55,-20.3
Kuba||S|wyspa:-79,22
Korsyka||SE|wyspa:9.1,42.1
Sardynia||SE|wyspa:9,40
Sycylia||SE|wyspa:14,37.6
Majorka||SE|wyspa:2.95,39.6
Irlandia||SE|wyspa:-8,53.2
Islandia||SE|wyspa:-18.5,64.8
Cypr||S|wyspa:33.2,35
Hokkaido||S|wyspa:143,43.4
Nowa Ziemia||SE|wyspy:51,70.5,69,77.2
Honsiu|Honshu|S|wyspa:138,36
Kiusiu|Kyushu|S|wyspa:130.9,32.5
Sikoku|Shikoku|S|wyspa:133.5,33.7
Sachalin||S|wyspa:143,50
Kuryle||S|wyspy:145.3,43.3,156.7,51
Sumatra||S|wyspa:102,-1
Jawa||S|wyspa:110,-7.3
Borneo|Kalimantan|S|wyspa:114,1
Celebes|Sulawesi|S|wyspa:120.3,-2
Filipiny||S|kraj:Filipiny
Hajnan|Hainan|S|wyspa:109.8,19.2
Cejlon|Sri Lanka|S|wyspa:80.7,7.5
Nowa Gwinea||S|wyspa:141,-5.5
Madagaskar||S|wyspa:47,-19
Haiti|Hispaniola|S|wyspa:-71,19
Portoryko|Puerto Rico|S|wyspa:-66.4,18.2
Nowa Fundlandia||S|wyspa:-56,48.7
Nowa Zelandia||S|kraj:Nowa Zelandia
Fidżi||S|kraj:Fidżi
Jamajka||S|wyspa:-77.3,18.1
Bornholm||E|wyspa:14.9,55.13
Eubea||E|wyspa:23.8,38.6
Fionia||E|wyspa:10.4,55.35
Gotlandia||E|wyspa:18.5,57.5
Hebrydy||E|wyspy:-7.8,55.5,-5.65,58.6
Hiuma|Hiiumaa|E|wyspa:22.6,58.9
Ibiza||E|wyspa:1.43,38.98
Korfu|Kerkira|E|wyspa:19.8,39.6
Kołgujew||E|wyspa:49,69.05
Kreta||E|wyspa:24.9,35.2
Lesbos||E|wyspa:26.3,39.2
Malta||E|wyspa:14.4,35.9
Wyspa Man|Man|E|wyspa:-4.55,54.2
Minorka||E|wyspa:4.1,39.97
Wyspa Niedźwiedzia|Niedźwiedzia|E|wyspa:19,74.45
Wyspy Normandzkie|Normandzkie|E|wyspy:-2.8,49.1,-1.95,49.8
Olandia||E|wyspa:16.65,56.7
Orkady||E|wyspy:-3.5,58.7,-2.3,59.45
Wyspy Owcze|Owcze|E|wyspy:-7.8,61.3,-6.2,62.5
Rodos||E|wyspa:28,36.2
Sarema|Saaremaa|E|wyspa:22.5,58.4
Svalbard|Spitsbergen|E|wyspy:9,76.3,35,81.2
Szetlandy||E|wyspy:-2.3,59.8,-0.7,60.95
Wajgacz||E|wyspa:59.6,70
Wielka Brytania||E|wyspa:-1.5,52.5
Wyspy Fryzyjskie|Fryzyjskie|E|wyspy:4.6,53.0,8.95,55.6
Zelandia||E|wyspa:11.8,55.5
Ziemia Franciszka Józefa||E|wyspy:44,79.6,66,82.2
"""
POLWYSPY = """
Półwysep Jork|Cape York, Jork|S|ne[143,-13]:Jork
Półwysep Eyre'a|Eyre|S|lad:135 -31.9, 137.9 -32.4, 137.4 -33.8, 136.2 -35.3, 134.9 -35.1, 133.9 -33 
Kathijawar|Kathiawar, Kathijawar|S|ne:Kathijawar
Półwysep Valdés|Valdes|S|ne:Półwysep Valdés
Jamał||S|ne:Jamał
Jukatan||S|ne:Jukatan
Ungava||S|ne:UNGAVA
Półwysep Szantuński|Szantung|S|ne:Szantung
Tajmyr||S|ne:Tajmyr
Floryda||S|ne:Floryda
Alaska||S|ne[-157,57]:Alaska
Półwysep Kalifornijski||S|ne:Półwysep Kalifornijski
Półwysep Somalijski||S|ne:Półwysep Somalijski
Półwysep Arabski||S|ne:Półwysep Arabski
Półwysep Malajski||S|ne:Półwysep Malajski
Półwysep Indyjski||S|ne&68,7.5,88,23:Subkontynent indyjski
Półwysep Koreański||S|ne:Półwysep Koreański
Kamczatka||S|ne:Kamczatka
Półwysep Skandynawski||SE|ne:Skandynawia
Półwysep Jutlandzki|Jutlandia|SE|ne:Jutlandia
Półwysep Kolski||SE|ne:Półwysep Kolski
Półwysep Apeniński|Włoski|E|lad:9.8 44.2, 12.6 44.2, 14.2 43, 16.6 42.2, 18.9 40.3, 17.3 38.8, 16.2 37.7, 15.63 38.0, 15.6 38.4, 14.8 40, 12 41.2, 9.8 42.6
Półwysep Bretoński|Bretania|E|ne:Bretania
Cotentin||E|lad:-2.1 49.85, -1.0 49.85, -1.1 49.3, -1.5 48.85, -1.8 48.9, -2.1 49.3
Półwysep Iberyjski|Pirenejski|E|ne:Półwysep Iberyjski
Kanin||E|ne:Kanin
Półwysep Kornwalijski|Kornwalia|E|lad:-6 49.8, -3.5 50.0, -3.3 50.6, -3.2 51.3, -4.7 51.3, -6 50.4
Półwysep Krymski|Krym|E|ne:Półwysep Krymski
Peloponez||E|ne:Peloponez
Pembroke||E|lad:-5.6 51.5, -4.65 51.5, -4.55 52.1, -5.6 52.1
"""
CIESNINY = """
Kanał Sueski|Sueski|S|linia:32.31 31.27, 32.32 30.7, 32.35 30.35, 32.57 29.93
Kanał Panamski|Panamski|S|linia:-79.92 9.38, -79.9 9.2, -79.68 9.12, -79.55 8.92
Kanał Kiloński|Kiloński|SE|linia:9.14 53.89, 9.35 54.15, 9.68 54.31, 10.15 54.37
Bosfor||SE|ne:Bosfor
Dardanele||SE|ne:Dardanele
Cieśnina Gibraltarska||SE|ne:Cieśnina Gibraltarska
Cieśnina Kaletańska||SE|woda:0.95 50.85, 1.35 51.25, 2.2 51.15, 1.55 50.6
Bab al-Mandab||S|ne:Bab al-Mandab
Cieśnina Ormuz||S|woda:55.6 26.3, 56.0 27.2, 57.2 27.1, 57.0 26.2, 56.4 26.0, 55.9 25.9
Cieśnina Malakka||S|ne:Cieśnina Malakka
Cieśnina La Pérouse'a|La Perousea, La Perouse|S|ne:Cieśnina La Pérouse'a
Cieśnina Torresa||S|ne:Cieśnina Torresa
Cieśnina Cooka||S|ne:Cieśnina Cooka
Cieśnina Tatarska||S|woda:138.2 46.4, 142.2 45.9, 142.4 48, 142.4 50, 142.4 52, 142.2 53.6, 140.8 53.4, 140.6 51.5, 139.8 49.8, 139.0 48
Cieśnina Makasarska|Makasar|S|ne:Cieśnina Makasarska
Cieśnina Beringa||S|woda:-170.4 65.2, -170.4 66.3, -167.3 66.2, -167.3 65.2
Cieśnina Bonifacio|Św. Bonifacego|E|woda:8.9 41.45, 9.6 41.45, 9.6 41.1, 8.9 41.1
Karskie Wrota||E|ne:Karskie Wrota
Kattegat||E|ne:Kattegat
Cieśnina Kerczeńska||E|woda:36.3 45.0, 36.4 45.5, 36.95 45.5, 36.85 45.0
Mały Bełt||E|woda:9.4 55.6, 10.0 55.6, 10.1 54.85, 9.6 54.9
Cieśnina Mesyńska||E|woda:15.4 38.32, 15.85 38.32, 15.75 37.85, 15.3 37.85
Cieśnina Otranto||E|woda:18.3 40.35, 19.5 40.65, 19.6 39.75, 18.3 39.7
Skagerrak||E|ne:Skagerrak
Sund|Øresund|E|ne:Sund
Cieśnina Sycylijska||E|woda:10.9 37.0, 12.4 38.0, 13.3 37.2, 11.5 36.4
Wielki Bełt||E|woda:10.7 55.75, 11.25 55.75, 11.25 54.85, 10.7 54.85
La Manche|Kanał La Manche, Kanał Angielski|E|ne:Kanał La Manche
Kanał Południowy|Canal du Midi|E|linia:1.44 43.61, 1.95 43.32, 2.36 43.22, 3.22 43.34, 3.55 43.34
Kanał Północny||E|woda:-6.4 55.15, -5.9 55.55, -5.4 55.3, -4.9 54.6, -5.7 54.4, -6.1 55.0
Kanał Śródlądowy|Mittellandkanal|E|linia:7.6 52.3, 8.9 52.35, 9.7 52.42, 10.8 52.43, 11.65 52.23
Kanał Świętego Jerzego|Św. Jerzego|E|woda:-6.7 52.0, -6.2 52.95, -4.5 52.9, -5.2 51.6
"""
ZATOKI = """
Zatoka Spencera||S|woda:136 -35.1, 137 -35.3, 137.9 -33.5, 138 -32.3, 137.3 -32.7, 136.0 -34.2
Zatoka Omańska||S|ne:Zatoka Omańska
Zatoka Adeńska||S|ne:Zatoka Adeńska
Zatoka Bengalska||S|ne:Zatoka Bengalska
Zatoka Perska||S|ne:Zatoka Perska
Zatoka Gwinejska||S|ne:Zatoka Gwinejska
Zatoka Campeche||S|ne:Campeche
Karpentaria|Zatoka Karpentaria|S|ne:Zatoka Karpentaria
Zatoka Biskajska||SE|ne:Zatoka Biskajska
Zatoka Botnicka||SE|ne:Zatoka Botnicka
Zatoka Tajlandzka||S|ne:Zatoka Tajlandzka
Wielka Syrta||S|ne:Wielka Syrta
Zatoka Meksykańska||S|ne:Zatoka Meksykańska
Zatoka Hudsona||S|ne:Zatoka Hudsona
Zatoka Kalifornijska||S|ne:Zatoka Kalifornijska
Zatoka San Matías|San Matias|S|ne:Zatoka San Matías
Breiðafjörður|Breida, Zatoka Breida|E|woda:-24.3 65.5, -24.3 64.9, -21.7 64.95, -21.7 65.65
Zatoka Czoska|Czosza|E|woda:45.3 68.4, 48.4 68.2, 48.4 66.5, 45.3 66.5
Zatoka Fińska||E|ne:Zatoka Fińska
Zatoka Gdańska||EP|woda:18.3 54.85, 19.95 54.95, 19.95 54.3, 18.3 54.2
Zatoka Genueńska||E|woda:7.9 43.85, 10.3 43.85, 10.1 44.6, 8.1 44.6
Zatoka Kilońska||E|woda:9.8 54.85, 10.9 54.6, 10.8 54.3, 9.7 54.3
Zatoka Lwia||E|ne:Zatoka Lwia
Zatoka Oneska||E|woda:36.5 65.0, 38.3 64.6, 38.4 63.6, 36.2 63.7, 34.5 64.6
Zatoka Ryska||E|ne:Zatoka Ryska
Zatoka Sarońska||E|woda:22.95 38.1, 23.75 38.05, 24.05 37.65, 23.5 37.35, 22.9 37.4
Zatoka Tarencka||E|woda:16.8 40.6, 17.9 40.6, 18.35 39.8, 17.15 39.0, 16.3 39.7
Zatoka Termajska|Salonicka|E|woda:22.4 40.7, 23.1 40.7, 23.75 39.9, 22.95 39.55, 22.4 39.9
"""
RZEKI = """
Wołga||SE|rzeka:Volga
Dunaj||SE|rzeka:Danube,Donau,Dunav,Duna
Ural||SE|rzeka:Ural
Dniepr||SE|rzeka:Dnieper,Dnepre,Dnipro,Dnepr
Don||SE|rzeka:Don
Peczora||SE|rzeka:Pechora
Ren||SE|rzeka:Rhine,Rhein,Rhin,Vorderrhein,Alpenrhein,Bovenrijn
Dwina|Północna Dwina|SE|rzeka[42,63]:Severnaya Dvina,Northern Dvina
Łaba|Elba|SE|rzeka:Elbe,Labe
Wisła||SEP|rzeka:Vistula,Wisła,Wisla
Loara||SE|rzeka:Loire
Tag|Tajo|SE|rzeka:Tajo,Tejo,Tagus
Moza|Maas|SE|rzeka:Meuse,Maas
Ebro||SE|rzeka:Ebro
Rodan||SE|rzeka:Rhône,Rhone
Sekwana||SE|rzeka:Seine
Pad||SE|rzeka:Po
Tamiza||SE|rzeka[-1,51.5]:Thames
Jangcy|Jangcy Ciang, Niebieska Rzeka|S|rzeka:Yangtze,Chang Jiang,Jinsha,Tongtian,Tuotuo
Ob||S|rzeka:Ob
Irtysz||S|rzeka:Irtysh,Ertis,Ertix
Huang He|Żółta Rzeka, Rzeka Żółta|S|rzeka:Huang,Huang He
Mekong||S|rzeka:Mekong,Lancang,Za
Amur||S|rzeka:Amur,Heilong Jiang
Lena||S|rzeka:Lena
Jenisej||S|rzeka:Yenisey,Verkhniy Yenisey
Indus||S|rzeka:Indus,Shiquan
Eufrat||S|rzeka:Euphrates,Al Furat,Firat
Syr-daria|Syr Daria|S|rzeka:Syr  Darya,Syr Darya
Brahmaputra||S|rzeka:Brahmaputra,Dihang,Yarlung,Jamuna
Saluin|Salwin|S|rzeka:Salween,Nu
Ganges||S|rzeka:Ganges
Amu-daria|Amu Daria|S|rzeka:Amu  Darya,Amu Darya,Panj
Tygrys||S|rzeka:Tigris,Dicle
Nil||S|rzeka:Nile,El Bahr el Abyad,Bahr el Jebel,Albert Nile,Victoria Nile
Kongo||S|rzeka:Congo,Lualaba
Niger||S|rzeka:Niger
Zambezi||S|rzeka:Zambezi
Oranje|Orange|S|rzeka:Orange
Okawango|Kubango|S|rzeka:Cubango,Okavango
Limpopo||S|rzeka:Limpopo
Senegal||S|rzeka:Sénégal,Bafing
Missisipi||S|rzeka[-91,35]:Mississippi
Missouri||S|rzeka:Missouri
Mackenzie||S|rzeka[-125,64]:Mackenzie
Jukon||S|rzeka:Yukon
Rzeka Świętego Wawrzyńca|Św. Wawrzyńca|S|rzeka:St. Lawrence;dodaj -74.7 45.0, -74.2 45.22, -73.75 45.42, -73.5 45.6, -73.15 46.0, -72.9 46.2, -72.5 46.35, -71.9 46.6, -71.25 46.78, -70.9 46.95, -70.4 47.3, -69.7 47.85, -69.0 48.35, -68.0 48.85, -67.0 49.2
Rio Grande||S|rzeka[-104,30]:Rio Grande
Kolorado||S|rzeka[-112,36]:Colorado
Kolumbia||S|rzeka:Columbia;bez -118.95,42,-110,46.5
Amazonka||S|rzeka:Amazonas,Amazon,Marañón
Parana||S|rzeka:Paraná;bez -62,-27.25,-56.3,-14
São Francisco|Sao Francisco|S|rzeka:São  Francisco,São Francisco
Orinoko||S|rzeka:Orinoco
Urugwaj||S|rzeka:Uruguay
Madera|Madeira|S|rzeka:Madeira
Murray||S|rzeka[142,-34.5]:Murray
Darling||S|rzeka:Darling,Barwon
Cisa||E|rzeka:Tisza,Tisa;odcinek 19.9,46.2,25,48.5
Dniestr||E|rzeka:Dniester,Dnestr,Nistru
Drawa||E|rzeka[17,46]:Drava,Drau
Duero||E|rzeka:Duero,Douro
Dźwina|Dźwina Zachodnia|E|rzeka:Daugava,Zapadnaya Dvina,Western Dvina
Garonna||E|rzeka:Garonne
Glomma||E|rzeka:Glomma,Glåma
Gwadalkiwir||E|rzeka:Guadalquivir
Gwadiana||E|rzeka:Guadiana
Inn||E|rzeka:Inn
Niemen||E|rzeka:Nemunas,Neman,Nyoman
Odra||EP|rzeka:Oder,Odra
Tyber||E|rzeka:Tevere,Tiber
Wezera||E|rzeka:Weser
Warta||P|rzeka:Warta
Bug||P|rzeka[23,52]:Bug,Western Bug,Zakhidnyy Buh
Narew||P|rzeka:Narew
San||P|rzeka[22,50]:San
Noteć||P|rzeka:Notec,Noteć
Pilica||P|rzeka:Pilica
Wieprz||P|rzeka:Wieprz
Dunajec||P|rzeka:Dunajec
Wkra||P|rzeka:Wkra
Bóbr||P|rzeka:Bóbr
Nysa Łużycka||P|rzeka:Luzicka Nisa,Lausitzer Neisse,Nysa Luzycka,Nysa Łużycka
Nysa Kłodzka||P|rzeka:Nysa Kłodzka
Drwęca||P|rzeka:Drwęca
Prosna||P|rzeka:Prosna
Bzura||P|rzeka:Bzura
Łyna||P|rzeka:Łyna
Gwda||P|rzeka:Gwda
"""
JEZIORA = """
Jezioro Eyre|Eyre|S|jez:137.3,-28.5
Jezioro Maracaibo|Maracaibo|S|ne:Maracaibo
Titicaca||S|jez:-69.4,-15.8
Jezioro Górne|Górne|S|jez:-88,47.7
Huron||S|jez:-82.5,44.8
Michigan||S|jez:-87,43.5
Wielkie Jezioro Niedźwiedzie|Niedźwiedzie|S|jez:-121,66
Wielkie Jezioro Niewolnicze|Niewolnicze|S|jez:-114,61.5
Erie||S|jez:-81.2,42.2
Winnipeg||S|jez:-98,52.6
Ontario||S|jez:-77.9,43.7
Nikaragua||S|jez:-85.4,11.5
Athabaska||S|jez:-109.5,59.2
Jezioro Reniferowe|Reniferowe|S|jez:-102.4,57.2
Jezioro Wiktorii|Wiktorii, Wiktoria|S|jez:33,-1
Tanganika||S|jez:29.6,-6.2
Malawi|Niasa|S|jez:34.5,-12
Czad||S|jez:14.3,13.1
Turkana|Jezioro Rudolfa, Rudolfa|S|jez:36.1,3.6
Jezioro Alberta|Alberta|S|jez:30.9,1.7
Morze Kaspijskie|Kaspijskie|S|ne:Morze Kaspijskie
Jezioro Aralskie|Aralskie, Morze Aralskie|S|jeziora:57.8,43.3,62,47.2
Bajkał||S|jez:107.7,53.3
Bałchasz||S|jez:74,46.2
Morze Martwe|Martwe|S|jez:35.5,31.5
Ładoga||SE|jez:31.5,60.8
Onega||SE|jez:35.5,61.7
Chanka||S|jez:132.4,45
Wener||SE|jez:13.3,58.9
Pejpus||SE|jez:27.5,58.7
Wetter||S|jez:14.5,58.3
Saimaa||SE|jez:28.2,61.3
Balaton||E|jez:17.7,46.85
Jezioro Bodeńskie|Bodeńskie|E|jez:9.4,47.6
Garda||E|jez:10.7,45.6
Jezioro Genewskie|Genewskie, Leman|E|jez:6.5,46.45
Gopło||EP|jez:18.36,52.6
Inari||E|jez:27.8,69
Jeziorak||EP|jez:19.6,53.72
Mamry||EP|jez:21.7,54.1
Melar||E|jez:17.2,59.45
Prespa||E|jez:21.0,40.87
Śniardwy||EP|jez:21.73,53.76
Jezioro Szkoderskie|Szkoderskie|E|jez:19.3,42.17
Wigry||EP|jez:23.08,54.03
"""
KOTLINY = """
Kotlina Kaszgarska|Tarymska|S|ne:Kotlina Kaszgarska
Kotlina Dżungarska||S|ne:Kotlina Dżungarska
Kotlina Konga|Kongo|S|lad:16 1, 18 3, 22 4, 26 3, 27 0, 26 -4, 22 -6.5, 18 -5, 16 -2
Kotlina Czadu|Czad|S|lad:13 17, 16 19, 20 17, 21 13, 18 10, 15 10.5, 13 13
Wielka Kotlina||S|ne:Wielka Kotlina
Gobi||S|ne:Gobi
Sahara||S|ne:Sahara
Sahel||S|ne:SAHEL
Namib||S|ne:Namib
Kalahari||S|ne:Kalahari
Atakama||S|ne:Atakama
Thar|Wielka Pustynia Indyjska|S|ne:Thar
Kyzył-kum||S|ne:Kyzył-kum
Kara-kum||S|ne:Kara-kum
"""
PRZYLADKI = """
Rów Mariański|Mariański|S|pasmo 45:142 11.3, 144 11.8, 146.5 13.8, 147.8 16.5, 147.5 19.5, 145.8 22, 143.8 24
Rów Sandwichu Południowego|Sandwich Południowy|S|pasmo 45:-29.5 -55.2, -26.5 -55.2, -24.8 -57, -25.2 -59.3, -27.5 -60.7
Rów Kermadec|Kermadec|S|pasmo 40:-175.8 -26.5, -177 -30, -178.2 -34, -179.3 -36.6
Grzbiet Śródatlantycki|Śródatlantycki|S|pasmo 70:-25 62.5, -31 57, -31 53, -28 46, -29.5 40, -36 35, -43.5 28, -46 23, -45 15, -40 11, -33 7.5, -25 1, -14 -1, -13 -10, -14 -20, -13.5 -30, -16 -40, -10 -48, -1 -54
Przylądek Horn|Horn|S|punkt:-67.27,-55.98
Przylądek Dobrej Nadziei||S|punkt:18.47,-34.36
Przylądek Północny|Nordkapp|S|punkt:25.78,71.17
Przylądek Matapan|Tajnaron|S|punkt:22.48,36.39
Przylądek Jork|York|S|punkt:142.53,-10.69
Przylądek Pariñas|Parinas|S|punkt:-81.33,-4.68
Przylądek Sable|Sable|S|punkt:-81.09,25.12
Przylądek Igielny|Igielny|S|punkt:20.0,-34.83
Przylądek Biały|Ras al-Abjad, Ras ben Sakka|S|punkt:9.75,37.35
Przylądek Zielony|Zielony|S|punkt:-17.53,14.74
Przylądek Hafun|Hafun|S|punkt:51.41,10.44
Przylądek Roca|Cabo da Roca, Roca|S|punkt:-9.5,38.78
"""
KRAINY = """
Pobrzeże Szczecińskie||P|lad:14.1 54.0, 14.9 54.15, 15.2 53.6, 14.9 53.1, 14.3 52.9, 14.1 53.3
Pobrzeże Koszalińskie||P|lad:14.9 54.2, 16.5 54.7, 18.0 55, 18.4 54.85, 17.3 54.45, 16.3 54.1, 15.2 53.9
Pobrzeże Gdańskie||P|lad:18.35 54.85, 19 54.5, 19.9 54.5, 19.7 54.1, 18.9 53.9, 18.55 54.3
Pojezierze Pomorskie||P|lad:15.1 53.5, 16.2 54.05, 17.4 54.42, 18.4 54.45, 18.7 53.7, 17.8 53.2, 16.3 53.1, 15.0 52.95
Pojezierze Mazurskie||P|lad:20.2 54.38, 22.8 54.45, 23.4 54.2, 23 53.8, 21.8 53.4, 20.2 53.3, 19.9 53.7
Pojezierze Wielkopolskie||P|lad:15.0 52.7, 16.8 52.95, 18.4 52.9, 18.9 52.5, 17.5 52.2, 15.5 52.1
Nizina Południowowielkopolska||P|lad:16.0 51.9, 17.5 52.18, 18.9 52.35, 19.25 51.7, 18.4 51.2, 16.6 51.5
Nizina Śląska||P|lad:15.9 51.4, 17.2 51.35, 18.0 50.8, 18.2 50.2, 17.7 50.2, 16.9 50.7, 16.1 51.1
Nizina Podlaska||P|lad:21.9 53.3, 23.3 53.75, 23.9 52.9, 23.6 52.2, 22.4 51.7, 21.95 52.2, 22 52.8
Polesie Lubelskie||P|lad:22.6 51.65, 23.6 51.95, 23.85 51.25, 22.9 51.38
Roztocze||P|pasmo 9:22.3 50.83, 23.2 50.55, 23.55 50.3
Kotlina Sandomierska||P|lad:20.2 50.05, 21.2 50.35, 21.9 50.7, 22.6 50.55, 23.0 50.1, 22.0 49.97, 21 49.98
Kotlina Oświęcimska||P|lad:18.5 50.0, 19.2 50.08, 19.8 50.02, 19.2 49.87, 18.7 49.87
Beskidy||P|pasmo 16:18.9 49.6, 19.6 49.6, 20.4 49.5, 21.2 49.5, 21.9 49.42
Bieszczady||P|lad:22.0 49.35, 22.5 49.38, 22.95 49.0, 22.2 49.05
Tatry||P|lad:19.75 49.31, 20.15 49.31, 20.15 49.1, 19.75 49.1
Karkonosze||P|pasmo 5:15.35 50.84, 15.6 50.79, 15.87 50.74
Kujawy||P|lad:17.95 53.0, 18.6 53.0, 19.2 52.6, 18.9 52.35, 18.2 52.45
Żuławy Wiślane|Żuławy|P|lad:18.75 54.35, 19.45 54.35, 19.5 54.1, 19.0 53.85, 18.7 54.05
Pojezierze Suwalskie||P|lad:22.4 54.45, 23.4 54.45, 23.45 53.95, 22.5 54.0
Równina Tucholska|Bory Tucholskie|P|lad:17.4 53.85, 18.4 53.85, 18.4 53.4, 17.5 53.45
Sudety||P|pasmo 18:15.05 51.0, 15.8 50.8, 16.4 50.65, 16.95 50.25
"""
ZESTAWY = {'gory':GORY,'wyzyny':WYZYNY,'niziny':NIZINY,'morza':MORZA,'wyspy':WYSPY,'polwyspy':POLWYSPY,'ciesniny':CIESNINY,'zatoki':ZATOKI,'rzeki':RZEKI,'jeziora':JEZIORA,'kotliny':KOTLINY,'przyladki':PRZYLADKI,'krainy':KRAINY}
def wczytaj():
    for z, t in ZESTAWY.items():
        for l in t.strip().split('\n'):
            n, alt, zakres, src = [x.strip() for x in l.split('|')]
            yield z, n, [a.strip() for a in alt.split(',') if a.strip()], zakres, src
if __name__ == '__main__':
    from collections import Counter
    print(Counter(z for z, *_ in wczytaj()), sum(1 for _ in wczytaj()))
