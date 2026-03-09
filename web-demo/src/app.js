document.addEventListener("DOMContentLoaded", () => {
    const cameraInput = document.getElementById("cameraInput");

    const workspaceContainer = document.getElementById("workspaceContainer");
    const drawingCanvas = document.getElementById("drawingCanvas");
    const undoBtn = document.getElementById("undoBtn");
    const saveBtn = document.getElementById("saveBtn");

    const resultContainer = document.getElementById("resultContainer");
    const finalImage = document.getElementById("finalImage");
    const shareBtn = document.getElementById("shareBtn");
    const downloadBtn = document.getElementById("downloadBtn");
    const logOutput = document.getElementById("logOutput");

    let isDrawing = false;
    let canvasContext = null;
    let strokeHistory = []; // Array per "Undo"
    let readyBase64 = null;

    // --- HELPER METADATI ---
    const printExifToScreen = (base64string) => {
        try {
            const exifObj = piexif.load(base64string);
            let output = "";
            let foundExif = false;

            if (exifObj["GPS"] && Object.keys(exifObj["GPS"]).length > 0) {
                output += "📍 Dati GPS salvati!\n";
                output += JSON.stringify(exifObj["GPS"], null, 2) + "\n\n";
                foundExif = true;
            }
            if (exifObj["Exif"] && exifObj["Exif"][piexif.ExifIFD.DateTimeOriginal]) {
                output += "🗓️ Data di Scatto salvata:\n";
                output += exifObj["Exif"][piexif.ExifIFD.DateTimeOriginal] + "\n\n";
                foundExif = true;
            }
            if (!foundExif) {
                output = "Nessun dato EXIF rilevato originariamente nell'immagine scattata.";
            }
            logOutput.innerText = output;
        } catch (e) { logOutput.innerText = "Errore lettura EXIF: " + e.message; }
    };

    // --- HELPER HISTORY (UNDO / REDO MANUALE) ---
    // Salva una "fotografia" dei pixel esatti del canvas nell'array
    function saveHistoryStep() {
        if (!canvasContext) return;
        const imgData = canvasContext.getImageData(0, 0, drawingCanvas.width, drawingCanvas.height);
        strokeHistory.push(imgData);
        updateUndoButton();
    }

    function updateUndoButton() {
        // Almeno 1 stato c'è (l'immagine originale), quindi serve che ce ne siano > 1 per annullare
        const canUndo = strokeHistory.length > 1;
        undoBtn.disabled = !canUndo;
        undoBtn.innerText = `↩️ Annulla (${Math.max(0, strokeHistory.length - 1)})`;
    }

    // Pressione del tasto Undo
    undoBtn.addEventListener("click", () => {
        if (strokeHistory.length > 1) {
            strokeHistory.pop(); // Elimina l'ultimo Canvas (quello sbagliato)
            const previousState = strokeHistory[strokeHistory.length - 1]; // Prendi quello ancora precedente
            canvasContext.putImageData(previousState, 0, 0); // Disegnalo!
            updateUndoButton();
        }
    });

    // --- CARICAMENTO FOTO DAL TELEFONO ---
    cameraInput.addEventListener("change", async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Reset cronologia e UI ad ogni nuova foto
        strokeHistory = [];
        updateUndoButton();
        workspaceContainer.style.display = "block";
        resultContainer.style.display = "none";
        logOutput.innerText = "Attendere...";

        try {
            const { ctx } = await ImageProcessor.loadToCanvas(file, drawingCanvas, 1000);
            canvasContext = ctx;

            // Salviamo lo Step 0 della cronologia: l'Immagine Appena Scattata (Pulita)
            saveHistoryStep();
        } catch (error) {
            console.error(error);
            alert("Errore nell'apertura dell'immagine.");
        }
    });

    // --- LOGICA DI DISEGNO TOUCH & MOUSE ---
    function getMousePos(canvas, evt) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        if (evt.touches && evt.touches.length > 0) {
            return {
                x: (evt.touches[0].clientX - rect.left) * scaleX,
                y: (evt.touches[0].clientY - rect.top) * scaleY
            };
        }
        return {
            x: (evt.clientX - rect.left) * scaleX,
            y: (evt.clientY - rect.top) * scaleY
        };
    }

    // Modalità "Blocchi Censor Grigio Solido"
    function drawSolidBrush(evt) {
        if (!isDrawing || !canvasContext) return;
        evt.preventDefault();

        const pos = getMousePos(drawingCanvas, evt);
        const radius = 30; // Dimensione pallino censura

        canvasContext.fillStyle = 'rgba(50, 50, 50, 0.95)';
        canvasContext.beginPath();
        canvasContext.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        canvasContext.fill();
    }

    // Eventi MOUSE (PC)
    drawingCanvas.addEventListener("mousedown", (e) => {
        isDrawing = true;
        drawSolidBrush(e);
    });
    drawingCanvas.addEventListener("mousemove", drawSolidBrush);

    // Quando la passata di pennello (Mouse) finisce, SALvIAMO lo step in cronologia!
    drawingCanvas.addEventListener("mouseup", () => {
        if (isDrawing) { isDrawing = false; saveHistoryStep(); }
    });
    drawingCanvas.addEventListener("mouseout", () => {
        if (isDrawing) { isDrawing = false; saveHistoryStep(); }
    });

    // Eventi TOUCH (Mobile iOS/Android)
    drawingCanvas.addEventListener("touchstart", (e) => {
        isDrawing = true;
        drawSolidBrush(e);
    }, { passive: false });
    drawingCanvas.addEventListener("touchmove", drawSolidBrush, { passive: false });

    // Quando alziamo il dito, SALVIAMO lo step in cronologia!
    drawingCanvas.addEventListener("touchend", () => {
        if (isDrawing) { isDrawing = false; saveHistoryStep(); }
    });
    drawingCanvas.addEventListener("touchcancel", () => {
        if (isDrawing) { isDrawing = false; saveHistoryStep(); }
    });

    // --- SALVATAGGIO FINALE ---
    saveBtn.addEventListener("click", async () => {
        try {
            saveBtn.innerText = "Salvataggio...";
            saveBtn.disabled = true;

            readyBase64 = await ImageProcessor.exportAndInjectExif(drawingCanvas, 0.8);

            workspaceContainer.style.display = "none";

            // Visualizza immagine compilata
            finalImage.src = readyBase64;

            // Backup download standard PC per chi non ha le WebShare API
            downloadBtn.href = readyBase64;

            printExifToScreen(readyBase64);
            resultContainer.style.display = "block";

            saveBtn.innerText = "✅ Fine e Continua";
            saveBtn.disabled = false;
        } catch (e) {
            console.error(e);
            alert("Errore durante il salvataggio");
        }
    });

    // --- WEB SHARE API (CONDIVISIONE TIPO APP NATIVA) ---
    shareBtn.addEventListener("click", async () => {
        if (!readyBase64) return;

        try {
            // Per far funzionare la "Condivisione Immagine" su iOS tramite Web, il base64
            // deve essere prima convertito brutalmente in "File Blob" binario (come fosse un file fisico hard disk)
            const fetchRes = await fetch(readyBase64);
            const blobData = await fetchRes.blob();
            // Creiamo un oggetto File Javascript con nome
            const imageFile = new File([blobData], "documento_censurato.jpg", { type: 'image/jpeg' });

            // Se il telefono (o Safari/Chrome) supporta il pannello di condivisione di sistema:
            if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
                await navigator.share({
                    // Non inviamo il "text", in questo modo Instagram/Whatsapp apriranno direttamente 
                    // l'interfaccia di invio foto, senza vederla come un testo con allegato.
                    files: [imageFile],
                    title: 'Documento Sicuro'
                });
            } else {
                // Fallback PC o browser antichi
                alert("Il tuo browser (probabilmente desktop) non supporta il menu condividi nativo. L'immagine verrà scaricata classicamente.");
                downloadBtn.click();
            }
        } catch (err) {
            console.warn("Condivisione fallita o annullata volontariamente dall'utente.", err);
        }
    });

});
