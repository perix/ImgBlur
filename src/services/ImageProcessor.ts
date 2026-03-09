import * as ImageManipulator from 'expo-image-manipulator';

const MAX_OUTPUT_SIZE = 1920;

export const resizeImageIfNecessary = async (uri: string): Promise<string> => {
    try {
        // First we get the image info to check its dimensions.
        // However, expo-image-manipulator doesn't directly provide a pre-check without manipulating.
        // But since we want the *longest* side to be at most 1920px, we can just supply the resize parameter 
        // to ImageManipulator. If the dimension is within limits, ImageManipulator will generally scale down,
        // though passing just one param dynamically requires us to fetch size first if we want strict control.
        // For simplicity and safety, we can resize the width or height conditionally, but ImageManipulator 
        // resize action accepts `{ width }` or `{ height }` and preserves aspect ratio.

        // A simple trick using expo-image-manipulator with only 'width' or 'height' preserves ratio.
        // We don't want to upscale, so we will only resize if necessary.
        // For that, we can use a small maneuver: get image dimensions first? 
        // Since Expo SDK 49+ Image.getSize can be used, but ImageManipulator itself can 
        // process it blindly by setting a max boundary if we know it. 
        // Actually, ImageManipulator doesn't support "max width/height" out of the box. 
        // Let's perform a lightweight manipulation to just get the meta info (or just assume we resize it).

        // As `expo-image-manipulator` requires at least one manipulation, we will just pass empty array 
        // first to get the dimensions.
        const initialResult = await ImageManipulator.manipulateAsync(
            uri,
            [],
            { compress: 1, base64: false }
        );

        const { width, height } = initialResult;
        const longestSide = Math.max(width, height);

        if (longestSide <= MAX_OUTPUT_SIZE) {
            // It's already small enough, just return original.
            return uri;
        }

        // We need to resize.
        const resizeParams = width > height
            ? { width: MAX_OUTPUT_SIZE }
            : { height: MAX_OUTPUT_SIZE };

        const resizedResult = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: resizeParams }],
            { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
        );

        return resizedResult.uri;
    } catch (error) {
        console.error("Errore durante il ridimensionamento dell'immagine:", error);
        throw error;
    }
};
