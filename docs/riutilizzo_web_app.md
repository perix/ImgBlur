# Riutilizzare la Logica dell'App in una Web App

Se desideri scorporare la funzionalità principale di ImgBlur (ridimensionamento, sfocatura e mantenimento parziale dei metadati EXIF) per utilizzarla all'interno di una normale **Web App responsive** (o PWA - Progressive Web App), l'approccio e le tecnologie cambiano leggermente.

Poiché un'applicazione web viene eseguita all'interno di un browser (Chrome, Safari, ecc.), non avrai a disposizione le librerie native di sistema (come `expo-image-manipulator` o il file system nativo), ma dovrai sfruttare le **Web API** standard.

Il grande vantaggio è che l'intero processo può avvenire **lato client** (nel browser del telefono dell'utente), garantendo la massima privacy senza dover inviare la foto a un server esterno.

Di seguito viene spiegato come creare questo "modulo" riutilizzabile.

---

## 1. Architettura del Modulo Web

Il tuo modulo ideale sarà una funzione JavaScript o una classe (es. `ImageProcessor`) che accetta in ingresso un file immagine (proveniente dalla fotocamera) e restituisce una stringa Base64 o un oggetto `Blob` contenente l'immagine processata con i soli metadati desiderati.

```javascript
// Esempio di firma della funzione
async function processAndBlurImage(file, options) {
  // 1. Estrae GPS e Data/Ora
  // 2. Disegna l'immagine su un Canvas (Downsizing)
  // 3. Applica la sfocatura (Blurring)
  // 4. Salva la nuova immagine in JPEG
  // 5. Re-inserisce i metadati estratti
  // 6. Restituisce il risultato
}
```

---

## 2. Flusso di Lavoro Dettagliato

### A. Acquisizione della Foto (Dalla Fotocamera)
In una Web App, puoi richiamare la fotocamera del dispositivo mobile utilizzando un semplice tag HTML `input`. L'attributo `capture="camera"` suggerisce al sistema operativo mobile di aprire direttamente l'app fotocamera invece della galleria.

```html
<!-- Cliccando questo pulsante, si aprirà la fotocamera del telefono -->
<input type="file" accept="image/*" capture="camera" id="cameraInput" />
```

In JavaScript, intercetterai l'evento `change` per ottenere il file scattato:
```javascript
document.getElementById('cameraInput').addEventListener('change', function(e) {
  const imageFile = e.target.files[0];
  // Passa imageFile al tuo modulo
});
```

### B. Lettura e Filtraggio dei Metadati (EXIF)
Proprio come nell'app React Native, la libreria **`piexifjs`** è perfetta anche per il web, essendo puro JavaScript.

Dovrai leggere il file originale come stringa Base64 e passarlo a Piexif per leggere tutti i metadati. Da questi, isoli solo:
1.  **ExifIFD.DateTimeOriginal** (Data e ora di scatto)
2.  **GPSIFD** (Tutti i dati relativi alle coordinate GPS)

Tutti gli altri metadati (modello del telefono, parametri di esposizione, lente, ecc.) li ignori o li svuoti intenzionalmente.

### C. Downsizing e Blurring (Tramite HTML5 Canvas)
Il browser offre uno strumento potentissimo per l'editing bidimensionale: l'elemento `<canvas>`. Non hai bisogno di Skia o librerie pesanti.

1.  **Downsizing**: Carichi l'immagine in un oggetto `Image` di DOM e la disegni rimpicciolita in un canvas temporaneo (non visibile in pagina).
    ```javascript
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Calcola le nuove dimensioni (es. max 1024px)
    canvas.width = newWidth;
    canvas.height = newHeight;
    
    // Disegna l'immagine originale rimpicciolendola
    ctx.drawImage(img, 0, 0, newWidth, newHeight);
    ```

2.  **Blurring**: Tramite le API Canvas, puoi sfocare l'intera immagine, oppure sfocare solo dei rettangoli specifici. Se usi il filtro CSS del context, puoi sfocare con l'hardware proxy del browser ad alte prestazioni:
    ```javascript
    // In alternativa, applicare sfocatura nativa pre-disegno
    ctx.filter = 'blur(10px)'; 
    ctx.drawImage(...)
    ```

### D. Esportazione Immagine Elaborata
Una volta che l'immagine sul canvas è stata ridimensionata e "confezionata" con il tuo effetto di censura (sia esso intero o a rettangoli), converti i dati "puri" del canvas in un formato standard compresso, come il JPEG.

```javascript
// Estrae l'immagine senza metadati in JPEG, compressione 80%
const newDataUrl = canvas.toDataURL('image/jpeg', 0.8);
```

### E. Reinserimento dei Metadati Filtrati
A questo punto, hai un'immagine `newDataUrl` alleggerita, sfocata e completamente priva di metadati (il canvas li perde tutti). 
Riprendi i metadati GPS e Data filtrati al passaggio "B", crei un nuovo bundle EXIF valido con `piexifjs.dump(exifData)` e lo inietti nella nuova immagine.

```javascript
const finalExifStr = piexifjs.dump(filteredExifObject);
const finalImageWithExif = piexifjs.insert(finalExifStr, newDataUrl);
// finalImageWithExif è una stringa Base64 (DataURL) pronta per l'uso!
```

---

## 3. Come Pacchettizzare Questo Modulo

Per rendere questo modulo facilmente importabile in qualsiasi tuo futuro progetto Web (es. un'app scritta in React.js, Vue, o semplice HTML/JS nativo), ti conviene strutturarlo in una classe indipendente.

Potresti creare un file `ImageProcessor.js`:

```javascript
import piexif from "piexifjs";

export class ImageCensorModule {
  
  static async processFromCameraTarget(file, blurOptions) {
      // 1. Estrazione EXIF con FileReader
      // 2. Creazione Canvas intermedio
      // 3. Applicazione filtri di Sfocatura o Maschere (passabili nelle blurOptions)
      // 4. Downsizing per evitare canvas troppo lenti
      // 5. Esportazione Canvas
      // 6. Pulizia EXIF e ri-applicazione solo di {GPS, Data}
      // 7. Ritorno dell'immagine sicura
  }
}
```

Nella tua Web App Responsive, semplicemente importerai questa classe e le darai in pasto il file che l'utente scatta con il proprio telefono. In questo modo mantieni completamente separata l'interfaccia utente (UI) e le regole della logica della tua applicazione ("Business Logic" & Manipolazione).
