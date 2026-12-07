# Microbit Reflex Game – gra zręcznościowa z rankingiem online

## 1. Cel projektu

Microbit Reflex Game to indywidualny projekt gry zręcznościowej wykorzystującej BBC Micro:bit, komunikację radiową, REST API oraz internetową bazę danych Firebase.

Celem projektu jest pomiar czasu reakcji gracza na sygnał wyświetlany na ekranie LED Micro:bita.

Po rozpoczęciu rozgrywki urządzenie odczekuje losowy czas, wyświetla sygnał, a następnie mierzy czas potrzebny użytkownikowi do naciśnięcia przycisku.

Uzyskany wynik w milisekundach, wraz z identyfikatorem gracza, jest wysyłany radiowo do bramy komunikacyjnej wykładowcy. Komputer wykładowcy przekazuje dane do mojego API, które zapisuje je w Firebase Realtime Database.

Zapisane wyniki można przeglądać na publicznej stronie WWW w postaci rankingu.

**Im krótszy czas reakcji, tym lepszy wynik.**

## 2. Architektura systemu

System składa się z sześciu podstawowych elementów.

### 2.1. BBC Micro:bit – gra

Micro:bit realizuje logikę gry, mierzy czas reakcji i wysyła uzyskany wynik przez radio.

Gra wykorzystuje przyciski A i B oraz wyświetlacz LED.

### 2.2. Micro:bit wykładowcy – brama

Drugie urządzenie Micro:bit, podłączone do komputera wykładowcy, odbiera wiadomości radiowe wysyłane na grupie 67.

### 2.3. Komputer wykładowcy

Komputer przekształca odebraną wiadomość do formatu JSON i wysyła żądanie HTTP POST na adres API wskazany w arkuszu.

### 2.4. REST API – FastAPI

API odpowiada za przyjmowanie wyników, zapisywanie ich do Firebase i udostępnianie danych do odczytu.

### 2.5. Firebase Realtime Database

Internetowa baza przechowuje identyfikatory graczy, uzyskane wyniki oraz daty i godziny zapisów.

### 2.6. Strona WWW

Strona napisana w HTML, CSS i JavaScript pobiera dane z API i prezentuje ranking czasu reakcji.

Ranking na dodatkowym urządzeniu fizycznym jest opcjonalny i nie jest realizowany w tym projekcie.

### Schemat komunikacji

**Zapisywanie wyniku:**

```text
Micro:bit – gra
       |
       | Radio, grupa 67
       v
Micro:bit wykładowcy
       |
       | USB
       v
Komputer wykładowcy
       |
       | HTTP POST /results
       v
FastAPI (Vercel)
       |
       v
Firebase Realtime Database
```

**Wyświetlanie rankingu:**

```text
Firebase Realtime Database
       |
       v
FastAPI – GET /ranking
       |
       v
Strona WWW (Vercel)
       |
       v
Ranking graczy
```

## 3. Gra Micro:bit

Gra została przygotowana w środowisku Microsoft MakeCode z wykorzystaniem JavaScript/TypeScript.

### Zasady rozgrywki

1. Po uruchomieniu urządzenie wyświetla literę `A`.
2. Naciśnięcie przycisku A rozpoczyna grę.
3. Urządzenie odczekuje losowo od 1500 do 3500 ms.
4. Na wyświetlaczu LED pojawia się znak potwierdzenia.
5. Gracz naciska przycisk B.
6. Urządzenie oblicza czas reakcji w milisekundach.
7. Wynik zostaje wysłany radiowo.
8. Micro:bit wyświetla wynik i wraca do stanu gotowości.

Naciśnięcie przycisku B przed sygnałem powoduje anulowanie próby bez wysyłania wyniku.

### Projekt MakeCode

https://makecode.microbit.org/S58076-74394-27656-60143

## 4. Standard komunikacji radiowej

Komunikacja została przygotowana zgodnie z ostatecznym standardem ustalonym przez wykładowcę.

| Parametr | Wartość |
|---|---|
| Grupa radiowa | 67 |
| Identyfikator | 22 |
| Format | `id|wynik` |
| Liczba transmisji | Jeden pakiet na zakończoną rozgrywkę |
| Maksymalna długość | 19 znaków |
| Identyfikator | Niepusty tekst ASCII |
| Wynik | Liczba całkowita |
| Dodatkowe szyfrowanie | Niewymagane |

Przykładowa wiadomość:

```text
22|394
```

Wiadomość zawiera identyfikator `22` oraz wynik `394 ms`.

Wartość identyfikatora jest traktowana jako tekst, aby zachować również identyfikatory z zerami na początku, np. `001`.

W kodzie gry ustawiona jest grupa:

```javascript
radio.setGroup(67)
```

Wynik jest przesyłany przy użyciu:

```javascript
radio.sendString(wiadomosc)
```

Przed transmisją sprawdzana jest długość wiadomości. Wysłanie następuje raz po prawidłowym zakończeniu rozgrywki.

**Adres API nie jest wysyłany przez radio.** Został podany w arkuszu wykładowcy.

## 5. REST API – Python FastAPI

Backend został zaimplementowany w Pythonie z wykorzystaniem frameworka FastAPI i opublikowany na platformie Vercel.

### Adres API

https://microbit-reflex-game.vercel.app/

### Dokumentacja Swagger UI

https://microbit-reflex-game.vercel.app/docs

### GET /

Endpoint służy do sprawdzania dostępności aplikacji.

### POST /results

Endpoint przyjmuje wynik gry i zapisuje go w Firebase.

**Adres:**

https://microbit-reflex-game.vercel.app/results

**Przykładowe żądanie JSON:**

```json
{
  "id": "22",
  "wynik": 394
}
```

API oczekuje identyfikatora typu `string` oraz wyniku typu `integer`.

Przed zapisaniem wyniku API dodaje datę i godzinę UTC.

Przykładowa struktura odpowiedzi:

```json
{
  "status": "OK",
  "zapisano": {
    "id": "22",
    "wynik": 394,
    "data": "2026-12-07T16:43:26+00:00"
  }
}
```

### GET /ranking

Endpoint umożliwia pobranie wszystkich zapisanych wyników.

**Adres:**

https://microbit-reflex-game.vercel.app/ranking

Zwraca tablicę obiektów JSON zawierających identyfikator gracza, wynik i datę.

Ranking jest sortowany rosnąco według czasu reakcji.

Każda rozgrywka jest osobnym rekordem. Ten sam identyfikator może występować wielokrotnie.

W API zastosowano CORS, aby umożliwić przeglądarce pobieranie publicznych wyników.

### Autoryzacja

Zgodnie z wymaganiami wykładowcy token autoryzacyjny jest opcjonalny.

Obecna wersja API nie wymaga nagłówka `Authorization`. Endpoint zapisu jest publiczny i przeznaczony do wykorzystania w projekcie zaliczeniowym.

## 6. Firebase Realtime Database

Wyniki są przechowywane w Firebase Realtime Database.

Każda rozgrywka jest zapisywana jako osobny rekord w gałęzi `wyniki`.

| Pole | Typ | Znaczenie |
|---|---|---|
| `id` | String | Identyfikator gracza |
| `wynik` | Integer | Czas reakcji w milisekundach |
| `data` | String | Data i godzina zapisu w UTC |

Przykładowy rekord:

```json
{
  "id": "22",
  "wynik": 394,
  "data": "2026-12-07T16:43:26+00:00"
}
```

Firebase automatycznie generuje unikalny klucz dla każdego zapisywanego rekordu.

Połączenie API z bazą jest realizowane przez Firebase Admin SDK.

Lokalnie wykorzystywany jest prywatny plik `serviceAccountKey.json`, natomiast na Vercel dane uwierzytelniające są udostępniane przez zmienną środowiskową `FIREBASE_CREDENTIALS`.

**Prywatny klucz Firebase nie jest przechowywany w publicznym repozytorium GitHub.**

## 7. Strona internetowa – ranking

Stronę wykonałem w HTML, CSS i JavaScript.

Została opublikowana jako oddzielny projekt na platformie Vercel.

### Publiczny adres strony

https://microbit-reflex-game-website.vercel.app/

Strona wykorzystuje metodę HTTP GET do pobierania danych z mojego API.

Prezentuje następujące informacje:

- Miejsce w rankingu.
- Identyfikator gracza.
- Czas reakcji w milisekundach.
- Datę i godzinę rozgrywki.
- Liczbę zapisanych wyników.

Wyniki są wyświetlane od najlepszego, czyli najkrótszego czasu reakcji.

Strona udostępnia przycisk **Odśwież ranking**, który pobiera aktualne dane z API.

W przypadku niepowodzenia pobrania danych wyświetlany jest odpowiedni komunikat.

## 8. Repozytorium GitHub

Kod źródłowy i dokumentacja projektu są przechowywane w repozytorium:

https://github.com/jakubmatwiej/Microbit-Reflex-Game

Najważniejsze pliki projektu:

```text
Microbit-Reflex-Game/
|
|-- app.py
|-- requirements.txt
|-- .gitignore
|-- README.md
|
|-- python/
|   |-- main.py
|
|-- website/
|   |-- index.html
|
|-- microbit/
|
|-- Microbit-Reflex-Game-C4-komplet.drawio
```

- `app.py` – punkt wejściowy aplikacji FastAPI na Vercel.
- `requirements.txt` – zależności środowiska Python.
- `python/main.py` – implementacja API i połączenia z Firebase.
- `website/index.html` – strona internetowa z rankingiem.
- `microbit/` – katalog przeznaczony na pliki gry.
- `.gitignore` – wykluczenia prywatnych danych i plików pomocniczych.
- `README.md` – dokumentacja projektu.

Udostępniony kod gry znajduje się w Microsoft MakeCode. Do repozytorium należy również dodać eksport projektu gry, aby dokumentacja zawierała kompletny kod źródłowy.

## 9. Architektura C4

Architekturę projektu dokumentuję za pomocą modelu C4 przygotowanego w diagrams.net.

Model obejmuje:

- **C1 – Context:** otoczenie systemu i jego użytkownicy.
- **C2 – Containers:** Micro:bit, brama, API, Firebase i strona WWW.
- **C3 – Components:** elementy API i ich odpowiedzialności.
- **C4 – Code:** struktura implementacji i najważniejsze elementy kodu.

Plik edytowalny:

https://github.com/jakubmatwiej/Microbit-Reflex-Game/blob/main/Microbit-Reflex-Game-C4-komplet.drawio

Diagramy wymagają końcowego sprawdzenia pod kątem ostatecznego formatu radiowego i aktualnej struktury systemu.

## 10. Wykonane testy

### Test API POST

Przesłano dane JSON do endpointu `POST /results`.

Odpowiedź HTTP: **200 OK**.

Wynik został zapisany w Firebase.

### Test API GET

Endpoint `GET /ranking` zwrócił zapisane wyniki w formacie JSON.

Potwierdzono poprawne zachowanie identyfikatorów tekstowych, w tym `001`.

### Test strony WWW

Sprawdzono pobieranie i prezentowanie danych z API.

Potwierdzono wyświetlanie identyfikatorów, wyników, dat oraz sortowania rosnącego.

### Test gry

W symulatorze MakeCode sprawdzono rozpoczęcie gry, wyświetlanie sygnału i pomiar czasu reakcji.

### Test komunikacji radiowej

Przeprowadzono test z dwoma symulatorami Micro:bit na grupie 67.

Nadajnik wysłał, a odbiornik odebrał wiadomość:

```text
22|394
```

Potwierdzono zgodność formatu danych z wymaganiami wykładowcy.

### Test zapisu i prezentacji wyniku

Przesłano testowy wynik `394` dla identyfikatora `22` za pomocą żądania HTTP POST.

Wynik pojawił się na stronie WWW po odświeżeniu rankingu.

### Test fizycznej bramy

Pełny test komunikacji z fizycznymi Micro:bitami i komputerem wykładowcy pozostaje do wykonania podczas integracji z udostępnionym sprzętem.

Test symulacji radia i test HTTP zostały wykonane osobno.

## 11. Instrukcja uruchomienia

### Gra Micro:bit

1. Otworzyć projekt w Microsoft MakeCode.
2. Wybrać `Edit Code`.
3. Podłączyć Micro:bita do komputera.
4. Wgrać projekt przy użyciu przycisku `Download`.
5. Po uruchomieniu programu nacisnąć A.
6. Poczekać na sygnał na wyświetlaczu LED.
7. Nacisnąć B.
8. Sprawdzić wyświetlony czas reakcji.

Micro:bit wysyła wynik radiowo na grupie 67.

Do pełnej integracji potrzebna jest uruchomiona brama odbiorcza wykładowcy.

### API

API działa na Vercel i nie wymaga ręcznego uruchamiania na komputerze podczas prezentacji.

Dokumentacja i testy:

https://microbit-reflex-game.vercel.app/docs

### Ranking WWW

Otworzyć:

https://microbit-reflex-game-website.vercel.app/

Kliknąć `Odśwież ranking`, aby pobrać najnowsze wyniki.

### Uruchomienie lokalnego API

Z katalogu głównego projektu, po zainstalowaniu zależności i skonfigurowaniu lokalnych danych Firebase:

```bash
pip install -r requirements.txt
python -m uvicorn app:app --reload
```

### Uruchomienie lokalnej strony

Z katalogu głównego projektu:

```bash
python -m http.server 5500 --directory website
```

Następnie otworzyć:

`http://localhost:5500`

Lokalna strona nadal pobiera wyniki z publicznego API na Vercel.

## 12. Aktualny stan projektu

**Zrealizowane i sprawdzone:**

- Gra czasu reakcji w symulatorze MakeCode.
- Stały identyfikator `22`.
- Komunikacja radiowa na grupie 67.
- Odbiór wiadomości `22|394` w symulatorze.
- API FastAPI udostępnione na Vercel.
- Zapisywanie wyników przez `POST /results`.
- Odczytywanie rankingu przez `GET /ranking`.
- Baza Firebase Realtime Database.
- Publiczna strona WWW z rankingiem.
- Test odczytu i zapisu danych przez HTTP.
- Repozytorium i dokumentacja projektu.

**Do końcowej weryfikacji przed zaliczeniem:**

- Wgranie programu na fizycznego Micro:bita.
- Test komunikacji z fizyczną bramą wykładowcy.
- Eksport kodu gry do repozytorium GitHub.
- Kontrola zgodności diagramów C4 z końcową implementacją.

## 13. Podsumowanie

Projekt łączy programowanie urządzenia Micro:bit z komunikacją radiową, REST API, bazą danych w chmurze oraz stroną internetową.

Zastosowałem niezależne elementy systemu komunikujące się przez ustalone interfejsy.

Dzięki temu API, baza danych i strona WWW mogą działać bez konieczności lokalnego uruchamiania serwera na moim komputerze.

Wykonane testy potwierdziły działanie gry i transmisji w symulatorze oraz zapisywanie i prezentowanie wyników przez API i stronę WWW. Końcowy test fizycznej integracji zostanie wykonany z wykorzystaniem urządzeń wykładowcy.
