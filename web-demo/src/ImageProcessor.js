/**
 * Modulo di elaborazione estesa per scenari interattivi.
 */
class ImageProcessor {
    // Stato interno persistente per mantenere Exif durante i disegni
    static lastExifStr = null;

    /**
     * Passo 1: Legge l'immagine, la ridimensiona al Canvas per consentire il disegno.
     * Estrae e mette da parte in RAM i metadati EXIF.
     */
    static loadToCanvas(file, canvas, maxWidth = 1024) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);

            reader.onload = (e) => {
                const originalBase64 = e.target.result;

                // Estrazione EXIF
                try {
                    const exifObj = piexif.load(originalBase64);
                    const newExif = { "0th": {}, "Exif": {}, "GPS": {}, "1st": {}, "Interop": {} };
                    let hasData = false;

                    if (exifObj && exifObj["GPS"] && Object.keys(exifObj["GPS"]).length > 0) {
                        newExif["GPS"] = exifObj["GPS"];
                        hasData = true;
                    }
                    if (exifObj && exifObj["Exif"] && exifObj["Exif"][piexif.ExifIFD.DateTimeOriginal]) {
                        newExif["Exif"][piexif.ExifIFD.DateTimeOriginal] = exifObj["Exif"][piexif.ExifIFD.DateTimeOriginal];
                        hasData = true;
                    }
                    if (hasData) {
                        ImageProcessor.lastExifStr = piexif.dump(newExif);
                    } else {
                        ImageProcessor.lastExifStr = null;
                    }
                } catch (exifError) {
                    console.warn("Lettura EXIF fallita.", exifError);
                    ImageProcessor.lastExifStr = null;
                }

                // Caricamento su Canvas Resized
                const img = new Image();
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');

                    // Disegna foto intera pulita come base per giocarci!
                    ctx.drawImage(img, 0, 0, width, height);

                    resolve({ width, height, ctx });
                };
                img.onerror = () => reject(new Error("Errore nel caricamento del Canvas"));
                img.src = originalBase64;
            };
            reader.onerror = () => reject(new Error("Errore FileReader"));
        });
    }

    /**
     * Passo 2: Fine lavori. Raccoglie l'immagine interattiva dal canvas, compila in JPG e inserisce l'Exif incollato al Passo 1.
     */
    static exportAndInjectExif(canvas, quality = 0.8) {
        return new Promise((resolve, reject) => {
            try {
                // Genera la foto piatta finale dal canvas HTML
                const processedBase64 = canvas.toDataURL('image/jpeg', quality);

                // Mette i dati GPS al loro posto se esistevano
                if (ImageProcessor.lastExifStr) {
                    const finalImage = piexif.insert(ImageProcessor.lastExifStr, processedBase64);
                    resolve(finalImage);
                } else {
                    resolve(processedBase64);
                }
            } catch (err) {
                console.error("Errore exportAndInjectExif", err);
                reject(err);
            }
        });
    }
}
