# Tegnsprog til tale

> **Tidlig version.** 15 af de 18 tegn er tjekket mod videoer af rigtigt dansk
> tegnsprog. Appen er endnu ikke afprøvet af en underviser.

Lav et tegn foran kameraet, så siger appen ordet højt på dansk. Appen
lærer dig 18 tegn. Flere tilføjer du ved at vise dem tre gange eller
bruge et videoklip.

**Windows:** installér [Python](https://www.python.org/downloads/), og dobbeltklik på
`tegn/start-windows.bat`. **Mac og Linux:**

```bash
python3 tegn/start.py
```

Første gang hentes håndsporingen (ca. 28 MB). Browseren åbner normalt selv, ellers:
<http://localhost:8788>

| Fane | Hvad |
|------|------|
| **Oversæt** | Lav tegn. Hvert ord siges højt og samles til en sætning. |
| **Lektion** | Fem lektioner med 18 tegn, hele håndalfabetet og en quiz. En figur viser alt, og kameraet tjekker dig. |
| **Se tegn** | Bladr gennem dine tegn som korte videoer. |
| **Øv** | Få et ord, lav tegnet, og få at vide om hånd, placering eller antal hænder er forkert. |
| **Mine tegn** | Tilføj tegn med kamera eller videofil, og gem en kopi. |

## På telefonen

Browsere giver kun adgang til kameraet over HTTPS. Med Tailscale:

```bash
sudo tailscale serve --bg --https=8443 8788
```

Åbn `https://<maskinens-navn>.<dit-tailnet>.ts.net:8443`. Telefonen regner selv,
så serveren kan godt være en Raspberry Pi.

## Hvad den ikke kan

- Den oversætter **enkelte tegn, ikke fuldt tegnsprog**. Dansk tegnsprog har sin
  egen grammatik med mimik, mundstillinger og brug af rummet, og det ser appen
  ikke. Brug den ikke i stedet for en tolk.
- Den kan 18 tegn og håndalfabetet fra start. Flere finder du i
  [Ordbog over Dansk Tegnsprog](https://www.tegnsprog.dk) og optager selv.
- Meget ens tegn kan forveksles. Optag flere eksempler med "Flere".

Brug kun videoer, du selv har lavet eller har lov til at bruge.

## Privatliv

Billederne behandles i browseren og sendes ingen steder hen. MediaPipe prøver selv
at sende brugsstatistik til Google; serverens CSP blokerer det. Tegn og klip
gemmes kun på enheden.

## Test

```bash
node --test tegn/core.test.mjs
```

Håndsporing: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache-2.0).
