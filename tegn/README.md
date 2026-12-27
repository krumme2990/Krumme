# Tegnsprog til tale

> **Tidlig version.** Hele forløbet er testet i Chromium med en konstrueret
> testvideo og to tegn, men endnu ikke med rigtigt tegnsprog eller på en telefon.

Lav et tegn foran kameraet, så siger appen ordet højt på dansk. Du lærer selv
appen tegnene: vis et tegn tre gange, eller brug et videoklip.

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
| **Lektion** | Begynderlektion: tre tegn, mimik og en quiz. |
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
- Den kender ingen tegn fra start. Lær den dem fra en, der kan dansk tegnsprog.
  [Ordbog over Dansk Tegnsprog](https://www.tegnsprog.dk) er god til opslag.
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
