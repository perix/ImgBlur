import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import {
    Canvas,
    Image,
    useImage,
    Path,
    Skia,
    SkPath,
    Mask,
    Blur,
    Rect,
    Group
} from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface Props {
    imageUri: string;
    shouldSaveLocally: boolean;
    onToggleSave: (val: boolean) => void;
    onSave: (skiaImageSnapshot: any) => void;
    onCancel: () => void;
}

export const ObfuscationCanvas: React.FC<Props> = ({ imageUri, shouldSaveLocally, onToggleSave, onSave, onCancel }) => {
    const image = useImage(imageUri);
    const [renderTrigger, setRenderTrigger] = useState(0);
    const paths = useRef<SkPath[]>([]);
    const currentPath = useRef<SkPath | null>(null);
    const canvasRef = useRef<any>(null);

    const screenWidth = Dimensions.get('window').width;
    const screenHeight = Dimensions.get('window').height * 0.7;

    // Calculate scaled dimensions to fit the screen
    let displayWidth = screenWidth;
    let displayHeight = screenHeight;
    let scaleX = 1;
    let scaleY = 1;

    if (image) {
        const imgRatio = image.width() / image.height();
        const screenRatio = screenWidth / screenHeight;

        if (imgRatio > screenRatio) {
            displayWidth = screenWidth;
            displayHeight = screenWidth / imgRatio;
        } else {
            displayHeight = screenHeight;
            displayWidth = screenHeight * imgRatio;
        }
    }

    const panGesture = Gesture.Pan()
        .runOnJS(true)
        .onStart((e) => {
            const path = Skia.Path.Make();
            path.moveTo(e.x, e.y);
            currentPath.current = path;
            setRenderTrigger(v => v + 1);
        })
        .onUpdate((e) => {
            if (currentPath.current) {
                currentPath.current.lineTo(e.x, e.y);
                setRenderTrigger(v => v + 1);
            }
        })
        .onEnd(() => {
            if (currentPath.current) {
                // Skia paths are completely thread safe when drawn synchronously in JS thread.
                paths.current.push(currentPath.current);
                currentPath.current = null;
                setRenderTrigger(v => v + 1);
            }
        });

    const undoLastPath = () => {
        paths.current.pop();
        setRenderTrigger(v => v + 1);
    };

    const handleSave = () => {
        if (canvasRef.current) {
            const snapshot = canvasRef.current.makeImageSnapshot();
            onSave(snapshot);
        }
    };

    if (!image) {
        return (
            <View style={styles.loadingContainer}>
                <Text>Caricamento immagine in corso...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.instructionText}>
                Trascina il dito sulle aree da sfocare (es. volti, targhe)
            </Text>

            <GestureDetector gesture={panGesture}>
                <View style={{ width: displayWidth, height: displayHeight, overflow: 'hidden' }}>
                    <Canvas style={{ flex: 1 }} ref={canvasRef}>
                        {/* Draw standard image as background */}
                        <Image
                            image={image}
                            fit="contain"
                            x={0}
                            y={0}
                            width={displayWidth}
                            height={displayHeight}
                        />

                        {/* If there are any drew paths, apply mask with blur on top */}
                        {paths.current.length > 0 || currentPath.current ? (
                            <Mask
                                mask={
                                    <Group>
                                        {paths.current.map((p, index) => (
                                            <Path key={index} path={p} color="black" style="stroke" strokeWidth={30} strokeCap="round" strokeJoin="round" />
                                        ))}
                                        {currentPath.current && (
                                            <Path path={currentPath.current} color="black" style="stroke" strokeWidth={30} strokeCap="round" strokeJoin="round" />
                                        )}
                                    </Group>
                                }
                            >
                                {/* Image to be blurred inside the masked area */}
                                <Image
                                    image={image}
                                    fit="contain"
                                    x={0}
                                    y={0}
                                    width={displayWidth}
                                    height={displayHeight}
                                >
                                    <Blur blur={20} />
                                </Image>
                            </Mask>
                        ) : null}
                    </Canvas>
                </View>
            </GestureDetector>

            <View style={styles.toolbarWrapper}>
                <TouchableOpacity style={styles.checkboxContainer} onPress={() => onToggleSave(!shouldSaveLocally)}>
                    <Ionicons
                        name={shouldSaveLocally ? 'checkbox-outline' : 'square-outline'}
                        size={24}
                        color="#fff"
                    />
                    <Text style={styles.checkboxLabel}>Salva nel rullino</Text>
                </TouchableOpacity>

                <View style={styles.toolbar}>
                    <TouchableOpacity style={styles.toolBtn} onPress={undoLastPath} disabled={paths.current.length === 0}>
                        <MaterialIcons name="undo" size={28} color={paths.current.length === 0 ? "#666" : "#fff"} />
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.toolBtn, styles.saveBtn]} onPress={handleSave}>
                        <MaterialIcons name="share" size={24} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.btnTextSave}>Condividi</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.toolBtn} onPress={onCancel}>
                        <MaterialIcons name="cancel" size={28} color="#ff4444" />
                    </TouchableOpacity>
                </View>
            </View>
        </View >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-start',
        backgroundColor: '#000',
        paddingTop: 40,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    instructionText: {
        color: '#fff',
        fontSize: 14,
        marginBottom: 20,
        textAlign: 'center',
        paddingHorizontal: 20,
    },
    toolbarWrapper: {
        width: '100%',
        position: 'absolute',
        bottom: 0,
        backgroundColor: '#111',
        paddingBottom: 20,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: 5,
    },
    checkboxLabel: {
        color: '#fff',
        marginLeft: 8,
        fontSize: 14,
    },
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    toolBtn: {
        padding: 10,
    },
    saveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#007AFF',
        borderRadius: 8,
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    btnText: {
        color: '#fff',
        fontSize: 16,
    },
    btnTextSave: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    btnTextCancel: {
        color: '#ff4444',
        fontSize: 16,
    },
    disabledText: {
        color: '#666',
    }
});
