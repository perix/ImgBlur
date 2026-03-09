# Integrazione del Modulo ImgBlur in una Web App Completa

Questo documento spiega come inserire la logica di offuscamento immagini (e mantenimento metadati) creata nel POC `web-demo`, all'interno di un'applicazione Web reale (es. React.js, Vue.js, Angular, o Vanilla JS avanzato).

---

## 1. Il Concetto di "Modulo Isolato"

Nel file `src/ImageProcessor.js` abbiamo definito la classe `ImageProcessor`. Questa classe è progettata per essere "agnostica" rispetto all'interfaccia utente (UI). Non manipola il DOM (es. non usa `document.getElementById`), ma prende in ingresso un file (un `Blob` o `File` del browser) e restituisce una Promessa (`Promise`) che risolve con l'immagine elaborata (in `Base64 DataURL`).

Questo approccio disaccoppiato è il pilastro per riutilizzare la funzionalità in qualsiasi framework.

---

## 2. Installazione delle Dipendenze

Mentre nella cartella demo abbiamo caricato `piexifjs` tramite CDN nel tag `<head>`, in una Web App moderna basata su Node.js/NPM (es. Next.js, Vite, Create React App), installerai la libreria tramite terminale:

```bash
npm install piexifjs
```

In questo modo, all'interno del tuo file `ImageProcessor.js`, aggiungerai l'import in cima al file:

```javascript
// Esportiamo la classe per poterla importare in altri file
export class ImageProcessor { ... }

// Importiamo la libreria installata da NPM
import * as piexif from "piexifjs";
```

---

## 3. Esempio di Integrazione in React.js (Web)

Immaginiamo di voler creare il componente "Carica e Offusca" in ReactJS per il web.

### Il Componente React (`PhotoUploader.jsx`)

```jsx
import React, { useState } from 'react';
import { ImageProcessor } from './utils/ImageProcessor'; // Importi il tuo file!

export default function PhotoUploader() {
  const [processedImage, setProcessedImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Gestione dell'evento di scatto o selezione file
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsProcessing(true);

    try {
      // Chiamiamo il nostro modulo isolato!
      const finalBase64 = await ImageProcessor.processImage(file, { 
        maxWidth: 1024, 
        blurAmount: 20 
      });
      
      // Impostiamo il risultato nello stato dell'applicazione
      setProcessedImage(finalBase64);
      
    } catch (err) {
      console.error("Errore elaborazione:", err);
      alert("Si è verificato un errore");
    } finally {
      setIsProcessing(false);
    }
  };

  // Funzione fittizia per simulare l'invio dell'immagine sicura a un server
  const uploadToServer = async () => {
    // 1. Converti il Base64 in file Blob (opzionale a seconda delle tue API)
    const response = await fetch(processedImage);
    const blob = await response.blob();
    
    // 2. Componi la richiesta form-data
    const formData = new FormData();
    formData.append("safe_image", blob, "censured.jpg");

    // 3. Invio a un ipotetico backend Node/Python
    // await fetch("https://api.tuosito.com/upload", { method: "POST", body: formData });
    alert("Immagine sicura inviata (simulazione)!");
  };

  return (
    <div className="uploader-box">
      <h2>Carica un Documento Sensibile</h2>
      
      {/* Input nativo per foto. Se su mobile, apre la fotocamera */}
      <input 
        type="file" 
        accept="image/*" 
        capture="camera" 
        onChange={handleFileChange} 
      />

      {isProcessing && <p>Elaborazione sicura in locale...</p>}

      {processedImage && (
        <div style={{ marginTop: '20px' }}>
          <h4>Risultato Sicuro (Dati conservati, contenuto sfocato):</h4>
          <img 
            src={processedImage} 
            alt="Elaborazione terminata" 
            style={{ maxWidth: '100%', borderRadius: '10px' }} 
          />
          <br/>
          <button onClick={uploadToServer}>Invia al Database</button>
        </div>
      )}
    </div>
  );
}
```

---

## 4. Architettura per la UX Completa ("Touch to Blur")

Nella demo fornita per farti vedere il Proof of Concept, il rettangolo sfocato viene generato **automaticamente** al centro dell'immagine.

Nella tua applicazione reale, vorrai che sia l'utente a passare il dito (o il mouse) per decidere cosa sfocare.
Per farlo sul Web, il flusso d'integrazione è il seguente:

1. **Lettura EXIF anticipata**: Appena l'utente carica la foto, usi la riga `reader.readAsDataURL` per leggere l'Exif e salvarlo nello stato del Componente (es. `const [savedExif, setSavedExif] = useState(null)`).
2. **Disegno su Canvas Visibile**: Crei un elemento `<canvas>` **visibile sul DOM** a cui assegni l'immagine intonsa.
3. **Ascolto degli Eventi Mouse/Touch**: Aggiungi EventListener per `mousedown`, `mousemove` (o `touchstart`, `touchmove` su mobile) al canvas visibile.
4. **Disegno Dinamico**: Ogni volta che il mouse/dito si muove, ottieni le coordinate (`offsetX`, `offsetY`) e invochi il metodo `ctx.filter='blur(15px)'; ctx.drawImage(...)` solo su quelle piccole porzioni, tracciando il percorso del dito, lasciando tutto il resto a `ctx.filter='none'`.
5. **Esportazione Finale con Re-iniezione EXIF**: Quando l'utente preme il tasto "Salva", chiami una funzione che riprende il Base64 dal Canvas finale modificato, recupera lo stato `savedExif`, usa `piexif.insert(savedExif, base64Canvas)` e genera il file finale e pronto da caricare sui server sicuri.

Seguendo questo pattern, potrai riciclare questi frammenti logici in qualsiasi Single Page Application o PWA senza dipendere dalle API native del telefono (come faceva Expo).
