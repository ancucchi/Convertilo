# Convertilo

**Convertilo** (Versione `1.1`) è un'applicazione web single-page progettata per ispezionare, tagliare con precisione ai fotogrammi chiave (keyframe) e convertire file video registrati con iPhone (`.MOV` e `.MP4`, inclusi flussi **HEVC / H.265**, **H.264** e **Apple ProRes**) direttamente all'interno del browser, senza inviare alcun file verso server esterni.

L'applicazione è sviluppata per operare al **100% offline** su server web locali (come **Windows 11 IIS**) su protocollo **HTTP standard** (senza necessità di HTTPS né di intestazioni `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` o `SharedArrayBuffer`).

---

## Caratteristiche Principali

- **Elaborazione 100% Locale e Privata:** Tutti gli asset JavaScript, CSS, icone SVG, parser MP4Box e binari WebAssembly di FFmpeg risiedono localmente nella cartella del sito. Nessuna chiamata a CDN esterni, nessun caricamento su cloud.
- **Compatibilità HTTP senza SharedArrayBuffer:** Utilizza il core **single-thread** di `@ffmpeg/core`, garantendo la piena compatibilità con server IIS su reti locali `http://`.
- **Ispezione Contenitore e Keyframe (`MP4Box.js`):** Analisi rapida degli atomi `moov` e `stss` dei file `.MOV` e `.MP4` per estrarre risoluzione, codec, durata, frame rate effettivo (FPS) e la mappa esatta di tutti i keyframe (I-frame).
- **Timeline NLE Interattiva:** Scrubbing continuo, indicatori visivi dei keyframe lungo la traccia, avanzamento al singolo fotogramma, salto immediato al keyframe precedente o successivo e maniglie trascinabili per impostare **Punto IN (Inizio)** e **Punto OUT (Fine)**.
- **Tre Modalità di Esportazione Dedicate:**
  1. **Salva tutto in MP4/H264:** Converte l'intero video in MP4 H.264 ad altissima qualità visivamente lossless.
  2. **Salva selezione (IN-OUT) in MP4/H264:** Ritaglia esattamente tra i marcatori IN e OUT ed esporta in MP4 H.264 master.
  3. **Salva selezione (IN-OUT) formato originale (Senza perdite):** Esegue un taglio istantaneo tramite copia diretta del flusso (`-c copy`), mantenendo invariato il contenitore originale (`.MOV` o `.MP4`) e senza alcuna ricodifica.
- **Finestra "Salva con nome" nativa:** Integrazione con l'API `window.showSaveFilePicker()` per scegliere direttamente la cartella e il nome del file di destinazione, con fallback automatico al download standard (`<a download>`) se il browser limita l'API su connessioni HTTP.

---

## Dettagli Tecnici sulla Massima Qualità

Convertilo è configurato per dare priorità assoluta alla fedeltà dell'immagine e dell'audio originale:

- **Ricodifica Master MP4 / H.264:**
  - Codec video: `libx264` con fattore di qualità `-crf 14` (visivamente indistinguibile dall'originale) e profilo `-preset slow` per la massima efficienza di compressione.
  - Campionamento crominanza: `-pix_fmt yuv420p` per garantire la compatibilità universale su Windows, macOS, smart TV e dispositivi mobili.
  - Streaming e apertura immediata: `-movflags +faststart` (sposta l'atomo `moov` in testa al file).
  - Audio ad alta fedeltà: `-c:a aac -b:a 320k`.
  - Conservazione dei metadati originali: `-map_metadata 0` e mappatura pulita dei flussi video/audio primari (`-map 0:v:0 -map 0:a?`) per evitare errori di muxing dovuti alle tracce timecode proprietarie Apple (`tmcd`).
- **Taglio Senza Perdite (Stream Copy):**
  - Utilizza `-c copy -avoid_negative_ts make_zero` per copiare bit per bit i pacchetti compressi originali, azzerando eventuali timestamp negativi all'inizio del segmento tagliato. Per tagli perfettamente puliti senza fotogrammi corrotti in testa, posizionare il **Punto IN** in corrispondenza di un keyframe usando i comandi dedicati.

---

## Scorciatoie da Tastiera

| Tasto | Azione |
| :--- | :--- |
| `Spazio` | Play / Pausa anteprima video |
| `I` | Imposta il **Punto IN (Inizio)** al timecode corrente |
| `O` | Imposta il **Punto OUT (Fine)** al timecode corrente |
| `←` / `→` | Avanza o arretra esattamente di un fotogramma (`1 / FPS`) |
| `Shift + ←` / `Shift + →` | Salta al **Keyframe precedente** o **Keyframe successivo** |

---

## Guida all'Installazione Offline su Windows 11 IIS

Per distribuire **Convertilo** su un server Windows 11 IIS completamente privo di accesso a Internet:

### 1. Compilazione del pacchetto statico
Su una macchina con Node.js installato, eseguire nella cartella del progetto:
```bash
npm install
npm run build
```
Il comando genera la cartella autonoma `dist/` contenente tutti i file statici pronti per la pubblicazione.

### 2. Struttura e file locali richiesti nella cartella IIS
Copiare l'intero contenuto della cartella `dist/` nella directory del sito IIS (es. `C:\inetpub\wwwroot\Convertilo\`). Verificare che siano presenti esattamente i seguenti file locali:

```text
Convertilo/
├── index.html
├── web.config                 # Configurazione MIME IIS (.wasm, .mjs, .mov, .mp4)
├── assets/
│   ├── index-*.js             # Bundle applicazione React + MP4Box + FFmpeg wrapper
│   └── index-*.css            # Fogli di stile compilati localmente
└── libs/
    ├── ffmpeg-core.js         # Core JavaScript single-thread di @ffmpeg/core
    ├── ffmpeg-core.wasm       # Binario WebAssembly di FFmpeg (~31 MB)
    └── mp4box.all.mjs         # Libreria locale MP4Box.js
```

### 3. Configurazione IIS (`web.config`)
Il file `web.config` incluso nella root dell'applicazione registra automaticamente i tipi MIME indispensabili su IIS:
- `.wasm` → `application/wasm`
- `.mjs` → `application/javascript`
- `.mov` → `video/quicktime`
- `.mp4` → `video/mp4`
- `.json` → `application/json`

È sufficiente creare un nuovo sito o un'applicazione virtuale in **Gestione IIS**, puntare alla cartella contenente `index.html` e `web.config`, e aprire l'URL locale (es. `http://localhost/Convertilo` o `http://server-locale/Convertilo`) in Microsoft Edge o Google Chrome.

---

*Versione 1.1 — Realizzato il 3 dicembre 2026 — Made by Ancucchi*
