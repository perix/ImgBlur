# Documentazione di Progetto: ImgBlur (React Native & Expo)

Questo documento funge da guida completa per comprendere l'architettura, le tecnologie utilizzate e l'intero ciclo di vita dell'applicazione "ImgBlur", dalla fase di sviluppo locale fino alla pubblicazione sugli store ufficiali (Apple App Store e Google Play Store). Questa guida è stata concepita appositamente per chi sta imparando a sviluppare in ambiente mobile, senza dare alcun passaggio per scontato.

---

## 1. Descrizione dell'Applicazione

**ImgBlur** è un'applicazione mobile pensata per la privacy. La sua funzione principale è consentire all'utente di oscurare (tramite effetto sfocatura) le parti sensibili delle proprie immagini prima di condividerle o salvarle.
Una caratteristica fondamentale dell'applicazione, che la differenzia dalle alternative più basilari, è l'attenzione alla **preservazione dei metadati EXIF** dell'immagine originale, in particolare il timestamp (data e ora di scatto) e la posizione GPS, che altrimenti verrebbero persi durante la manipolazione dell'immagine. Inoltre garantisce l'output nel formato originale (es. JPEG).

---

## 2. Tecnologie Utilizzate

L'applicazione è sviluppata con tecnologie moderne, multipiattaforma e basate sull'ecosistema React:

*   **React Native:** Il core framework creato da Meta che permette di scrivere codice in JavaScript/TypeScript e avere come risultato un'applicazione nativa per iOS e Android.
*   **Expo:** Una piattaforma e un framework strutturato attorno a React Native che semplifica drasticamente lo sviluppo mobile. Fornisce un set di API pronte all'uso per accedere all'hardware del dispositivo in modo uniforme su entrambe le piattaforme, riducendo l'attrito iniziale con i codici nativi (Swift/Kotlin).
*   **Librerie specifiche di Expo**:
    *   `expo-image-picker`: Per selezionare foto dalla galleria del dispositivo o scattarne di nuove con la fotocamera.
    *   `expo-image-manipulator`: Per le operazioni elementari di modifica delle immagini e conversione dei formati.
    *   `expo-file-system`: Per gestire la lettura e la scrittura dei file fisici sul dispositivo.
    *   `expo-media-library`: Per interfacciarsi con il rullino (gallery) e salvare in modo persistente le immagini elaborate.
*   **@shopify/react-native-skia:** Una potentissima libreria grafica 2D sviluppata da Shopify basata sul motore Skia (lo stesso che renderizza Chrome e Flutter). Viene impiegata per renderizzare le maschere di sfocatura con altissime prestazioni direttamente in React Native.
*   **React Native Reanimated & Gesture Handler:** Standard industriale per la gestione fluida di animazioni e gesti fisici sullo schermo (es. il trascinamento del dito per colorare/sfocare le aree target a 60-120 fps).
*   **Piexifjs:** Una libreria JavaScript dedicata alla lettura, manipolazione e reiniezione dei dati EXIF. Fondamentale per il requisito di preservazione di timestamp e GPS che le librerie native spesso perdono durante i passaggi di codifica/decodifica dell'immagine.

---

## 3. Come Testare l'App in Fase di Sviluppo

Sviluppare con Expo è come creare un sito web in locale: le modifiche al codice si riflettono quasi immediatamente sullo schermo del telefono. Per testare l'app in tempo reale (Live Reload & Fast Refresh), si utilizza l'app **Expo Go**.

### Prerequisiti iniziali per il tuo PC (Windows/Mac/Linux):
1.  **Node.js**: L'ambiente in cui gira Javascript sul tuo computer. Installarlo dal sito ufficiale.
2.  **Un editor di codice**: Visual Studio Code (VSCode) è fortemente raccomandato.

### Sul tuo dispositivo mobile (iOS o Android):
1.  Apri l'App Store (se hai un iPhone) o il Google Play Store (se hai Android).
2.  Cerca, scarica e installa l'app **"Expo Go"**.

### Passaggi per avviare il server di sviluppo:
1.  Apri il terminale del tuo editor integrato (es. VSCode) posizionandoti nella cartella radice del progetto: `c:\Code\MyFirstMobileApp`.
2.  Avvia l'ambiente di sviluppo col comando:
    ```bash
    npx expo start
    ```
    *(Nota: In alcune reti aziendali o firewallati si usa `npx expo start --tunnel` per far agganciare correttamente il telefono tramite i server ngrok).*
3.  Nel terminale apparirà un **Codice QR**.

###  Come testare su un dispositivo FISICO:

#### 📱 Android:
1.  Assicurati che PC e telefono siano sulla stessa connessione Wi-Fi.
2.  Apri l'app **Expo Go** su Android e usa la funzione all'interno dell'app "Scan QR Code", oppure apri direttamente l'app **Fotocamera** nativa.
3.  Inquadra il QR Code sul terminale del computer.
4.  L'app Expo Go scaricherà via WiFi il codice JavaScript dal tuo computer e lo compilerà al volo sul dispositivo.

#### 🍎 iOS (iPhone/iPad):
1.  Assicurati che PC e telefono siano sulla stessa connessione Wi-Fi.
2.  Non usare uno scanner dentro Expo Go. Apri direttamente l'app **Fotocamera** di base del tuo iPhone.
3.  Inquadra il QR sul PC. Apparirà in alto un popup giallo "Apri in Expo Go".
4.  Fai tap sul popup: il tuo iPhone si connetterà al tuo computer.

### Come testare su Emulatori/Simulatori (PC locale):
Se non vuoi usare un telefono fisico:
*   **Su Windows (per emulare Android):** Devi scaricare e installare Android Studio. Configurare un "Virtual Device" (emulatore del telefono come un Pixel). Eseguirlo e premere `a` nella finestra del terminale di Expo in funzione.
*   **Su Mac (per simulare iOS):** Devi scaricare "Xcode" ed i suoi simulatori. Avviare il server expo e premere `i` per aprire automaticamente il tutto nel simulatore.

---

## 4. Finalizzare per la Produzione e gli Store

Quando lo sviluppo finisce, i test con "Expo Go" non bastano più. Un'app in Expo Go in realtà è solo una porzione del tuo Javascript incollato in un'infrastruttura Expo gigante. Per andare negli Store l'app deve essere "compilata" in file nativi autonomi (`.ipa` per Apple, `.aab` per Android) con tanto di icone definitive.

Per fare questo Expo offre una piattaforma cloud chiamata **EAS (Expo Application Services)**, comodissima perché compila per macOS anche se il tuo PC è Windows.

### Fase Preparatoria Comune (il file `app.json`)
Il file `app.json` diventa il cuore pulsante delle configurazioni commerciali. Al suo interno andrai a definire:
1.  **Nome pubblico**: Quello visualizzato sotto l'icona sul portale.
2.  **Versioni**: `version` (come 1.0.0, utile al pubblico) e i codici di build interni (`versionCode` su Android e `buildNumber` su iOS), i quali devono essere incrementati di "1" ogni volta che carichi una nuova versione in store.
3.  **Identificativi univoci (Package/Bundle)**: Nomi come `com.tuaazienda.imgblur`. Sono la targa della tua applicazione per tutto il mondo.
4.  **Icona e SplashScreen**: Inserisci qui i percorsi ai tuoi file PNG dell'icona e della schermata di avvio, EAS li ridimensionerà automaticamente in tutte le decine di varianti richieste da iOS e Android.
5.  **Permessi Utente**: Come l'accesso alla galleria (`READ_EXTERNAL_STORAGE` o `NSPhotoLibraryUsageDescription`), fondamentali affinché Apple e Google non la rifiutino in fase istruttoria per accessi di privacy non dichiarati.

### Strumenti Necessari
1. Installa EAS CLI sul tuo terminale:
   ```bash
   npm install -g eas-cli
   ```
2. Crea un account gratuito su expo.dev.
3. Fai il login da terminale:
   ```bash
   eas login
   ```
4. Inizializza il progetto per la prima volta:
   ```bash
   eas build:configure
   ```

---

###  🤖 Procedura per Android (Google Play Store)

#### 1. Richieste Google:
Per pubblicare sul Google Play Store serve farsi un Account Developer Google. Richiede un pagamento **una-tantum di 25 dollari**.  

#### 2. Compilazione del File (`.aab`):
Sul terminale lancia:
```bash
eas build -p android --profile production
```
*   Alla prima esecuzione, `eas` noterà che non hai una "Keystore" (una firma crittografata). Ti chiederà se vuoi che lui ne generi e ne salvi una nei loro server sicuri ai fini della firma per te. Rispondi di **SI**. Questo è fondamentale.
*   Il codice verrà inviato nei server Expo e, dopo circa 10-15 minuti, il terminale emetterà un link da visitare in cui potrai scaricare il prezioso file **`.aab`** (Android App Bundle).

#### 3. Rilascio sul Play Store:
1.  Accedi alla console Google Play Console.
2.  Crea una "Nuova App" inserendo tutti i metadati (Titolo inglese, descrizione, screenshot app, un'icona alta risoluzione 512x512).
3.  Rispondi ai questionari sul Contenuto e sulla Sicurezza dei Dati (dichiara chiaramente che accedi alle foto ma NON le esporti nei server di altri).
4.  Sezione "**Testing / Produzione**": Fai "Crea Nuova Release". Fai la validazione e carica il tuo famoso file `.aab`. Salva, fai rollout alle versioni di revisione e attendi (da 1 ai 7 giorni solari per app che non hanno mai pubblicato nulla) la verifica manuale degli analisti di Google.

---

###  🍏 Procedura per iOS (Apple App Store)

*Attenzione: Il processo Apple è storicamente più formale e rigido.*

#### 1. Richieste Apple:
Per pubblicare si necessita obbligatoriamente dell'iscrizione all'**Apple Developer Program**, ha un costo di rinnovo di **99$ / Anno**. Se non paghi o non rinnovi, l'app sparisce dallo store. Serve avere un cellulare legato a tale ID per il 2FA obbligatorio.

#### 2. Compilazione del File (`.ipa`):
Sul terminale lancia:
```bash
eas build -p ios --profile production
```
*   Per questa fase si aprirà un pop-up o il prompt che ti chiederà l'email e la password del tuo account Apple Developer.
*   EAS accederà automaticamente al tuo pannello Apple (dialogando con le API) e andrà a registrare l'identificativo (`Bundle ID`), per poi scaricare i "Certificati di Produzione" e i "Profili di Provisioning" necessari per poter compilare legalmente un'app senza che tu debba sbattere la testa sul complicatissimo portale Apple Certificates.
*   Dopo 15-20 minuti d'attesa online, otterrai in output finale un file con estensione **`.ipa`**.

#### 3. Caricamento e Rilascio (TestFlight & App Store):
A differenza di Google dove fai tutto da browser, in Apple esistono due passaggi:

1.  **Invio in sede (Upload)**: Questo si può fare o usando il comando di Expo `eas submit -p ios` (che ha come parametro il link della build appena fatta) o manuale dal Mac tramite la geniale app inclusa "Transporter".
2.  **App Store Connect (dal browser)**: Accedi ad appstoreconnect.apple.com.
3.  Vedrai che dopo aver fatto l'upload la build apparirà un po' dopo sotto la sezione **TestFlight**. TestFlight è l'app ufficiale per i Beta Tester Apple: puoi inserire fino a 10.000 mail dei tuoi tester, e gli manderà il bottone magico per scaricare la tua app in Beta con le vere policy dell'operativo senza passaggi da sviluppatore.
4.  Quando in TestFlight è tutto OK, crea la versione in **Produzione**, inserisci le schermate (gli screenshot su iOS sono categorici e vanno fatti rispettando dimensioni al pixel perfette), compila la dichiarazione sulla privacy e fai "Invia per la Revisione" (Submit for Review).
5.  Apple è meticolosissima sui requisiti hardware della Privacy: se un test-robot o un revisore della mela preme per caricare un'immagine in ImgBlur, e il "messaggino" del popup di consenso `NSPhotoLibraryUsageDescription` non spiega chiaramente *PERCHÉ* ti serve la foto (es. va scritto "Imgblur necessita dell'accesso per permetterti di selezionare quali foto offuscare"), ti respingeranno l'app facendoti ripetere la trafila.
6.  Generalmente i loro tempi di verifica oscillano tra le 12 e le 48 ore. Scongiurate le bocciature, apparirà nello store.
