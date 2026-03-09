const piexif = require("piexifjs");

const newExifObj = {
    "0th": {
        [piexif.ImageIFD.DateTime]: "2024:03:08 12:00:00"
    },
    "Exif": {
        [piexif.ExifIFD.DateTimeOriginal]: "2024:03:08 12:00:00"
    },
    "GPS": {},
    "Interop": {},
    "1st": {},
    "thumbnail": null
};

const exifStr = piexif.dump(newExifObj);

// create a dummy 1x1 jpeg base64
const dummyBase64 = "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

const dataUri = "data:image/jpeg;base64," + dummyBase64;

try {
    const newDataUri = piexif.insert(exifStr, dataUri);
    console.log("Success! Starts with:", newDataUri.substring(0, 30));

    // verify
    const loaded = piexif.load(newDataUri);
    console.log("Loaded date:", loaded["Exif"][piexif.ExifIFD.DateTimeOriginal]);
} catch (e) {
    console.error("Failed to insert:", e);
}
