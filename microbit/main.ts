
let wiadomosc = ""
let wynik = 0
let startCzasu = 0
let stan = 0
let id = "22"

radio.setGroup(67)
basic.showString("A")

// Przycisk A rozpoczyna gre
input.onButtonPressed(Button.A, function () {
    if (stan == 0) {
        stan = 1
        basic.showIcon(IconNames.Asleep)

        // Losowy czas oczekiwania na sygnal
        basic.pause(randint(1500, 3500))

        if (stan == 1) {
            basic.showIcon(IconNames.Yes)
            startCzasu = input.runningTime()
            stan = 2
        }
    }
})

// Przycisk B zatrzymuje pomiar
input.onButtonPressed(Button.B, function () {
    if (stan == 1) {
        // Przycisk zostal nacisniety przed sygnalem
        stan = 0
        basic.showIcon(IconNames.No)
        basic.pause(1000)
        basic.showString("A")
    } else if (stan == 2) {
        wynik = input.runningTime() - startCzasu
        stan = 0

        // Jeden pakiet radiowy na rozgrywke
        wiadomosc = "" + id + "|" + wynik

        if (wiadomosc.length <= 19) {
            radio.sendString(wiadomosc)
            basic.showNumber(wynik)
        } else {
            basic.showString("ERR")
        }

        basic.showString("A")
    }
})
