const piexif = require("piexifjs");

try {
    const newExifObj = {
        "0th": {},
        "Exif": {},
        "GPS": {},
        "Interop": {},
        "1st": {},
        "thumbnail": null
    };

    const lat = 45.123;
    const lon = 12.456;

    const degToRational = (deg) => {
        const d = Math.floor(deg);
        const minFloat = (deg - d) * 60;
        const m = Math.floor(minFloat);
        const secFloat = (minFloat - m) * 60;
        const s = Math.round(secFloat * 10000);
        return [[d, 1], [m, 1], [s, 10000]];
    };

    newExifObj["GPS"][piexif.GPSIFD.GPSLatitudeRef] = "N";
    newExifObj["GPS"][piexif.GPSIFD.GPSLatitude] = degToRational(lat);
    newExifObj["GPS"][piexif.GPSIFD.GPSLongitudeRef] = "E";
    newExifObj["GPS"][piexif.GPSIFD.GPSLongitude] = degToRational(lon);

    const dump = piexif.dump(newExifObj);
    console.log("Dump successful, length:", dump.length);
} catch (e) {
    console.error("Dump failed:", e);
}
