# Webcams i Helsingør

Kort over offentligt tilgængelige webcams i Helsingør og omegn. Tryk på et kamera på kortet eller i listen for at se det. Kræver kun Python 3.

```bash
cd webcams
python3 server.py                 # åbn http://localhost:8788
BIND=0.0.0.0 python3 server.py    # også fra mobil/laptop på samme net eller Tailscale
```

- **`webcams.sql`** er databasen i læsbar form. Ret eller tilføj kameraer her, og genstart serveren; så bygges SQLite-filen `webcams.db` igen. Ret ikke i `webcams.db` direkte.
- **Status** (sender nu / offline) hentes fra kilderne og opdateres hvert par minutter. Kameraer med `kilde = 'ingen'` kan ikke tjekkes automatisk og vises altid som offline.
- Bruger et nyt kamera en anden afspiller end Nest, YouTube eller Windy, skal dens vært også føjes til `frame-src` i `server.py`.

Kun kameraer, som ejeren selv har offentliggjort, hører til her. Kort: © OpenStreetMap-bidragydere. Afspillere: Nest, YouTube og Windy.com.
