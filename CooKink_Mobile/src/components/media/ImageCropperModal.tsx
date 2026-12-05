import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, Dimensions, ActivityIndicator, StyleSheet, Image } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { X } from 'lucide-react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

interface ImageCropperModalProps {
  visible: boolean;
  imageUri: string | null;
  onCancel: () => void;
  onCrop: (croppedUri: string) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CROP_WIDTH = SCREEN_WIDTH;
const CROP_HEIGHT = SCREEN_WIDTH * 0.75; // 4:3

export default function ImageCropperModal({ visible, imageUri, onCancel, onCrop }: ImageCropperModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  useEffect(() => {
    if (visible && imageUri) {
      Image.getSize(imageUri, (width: number, height: number) => {
        setImageSize({ width, height });
      }, () => {
        setImageSize(null);
      });
    } else {
      setImageSize(null);
      setIsProcessing(false);
      scale.value = 1;
      savedScale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
    }
  }, [visible, imageUri]);

  // Derived base sizes
  const baseScale = imageSize ? Math.max(CROP_WIDTH / imageSize.width, CROP_HEIGHT / imageSize.height) : 1;
  const renderW = imageSize ? imageSize.width * baseScale : CROP_WIDTH;
  const renderH = imageSize ? imageSize.height * baseScale : CROP_HEIGHT;

  const clamp = (val: number, min: number, max: number) => {
    'worklet';
    return Math.min(Math.max(val, min), max);
  };

  const getBounds = (z: number) => {
    'worklet';
    const scaledW = renderW * z;
    const scaledH = renderH * z;
    const maxTx = Math.max(0, (scaledW - CROP_WIDTH) / 2);
    const maxTy = Math.max(0, (scaledH - CROP_HEIGHT) / 2);
    return { maxTx, maxTy };
  };

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.max(1, savedScale.value * e.scale);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      // Re-clamp translation if we zoomed out
      const { maxTx, maxTy } = getBounds(scale.value);
      translateX.value = withSpring(clamp(translateX.value, -maxTx, maxTx));
      translateY.value = withSpring(clamp(translateY.value, -maxTy, maxTy));
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      const { maxTx, maxTy } = getBounds(scale.value);
      translateX.value = clamp(savedTranslateX.value + e.translationX, -maxTx, maxTx);
      translateY.value = clamp(savedTranslateY.value + e.translationY, -maxTy, maxTy);
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinch, pan);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: renderW,
      height: renderH,
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value }
      ]
    };
  });

  const handleDone = async () => {
    if (!imageUri || !imageSize) return;
    try {
      setIsProcessing(true);

      const z = scale.value;
      const tx = translateX.value;
      const ty = translateY.value;

      const scaledW = renderW * z;
      const scaledH = renderH * z;

      // Crop coordinates relative to top-left of the scaled image
      const x = (scaledW / 2) - (CROP_WIDTH / 2) - tx;
      const y = (scaledH / 2) - (CROP_HEIGHT / 2) - ty;

      const effScale = baseScale * z;

      const cropX = Math.max(0, x / effScale);
      const cropY = Math.max(0, y / effScale);
      const cropW = Math.min(imageSize.width - cropX, CROP_WIDTH / effScale);
      const cropH = Math.min(imageSize.height - cropY, CROP_HEIGHT / effScale);

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            crop: {
              originX: Math.round(cropX),
              originY: Math.round(cropY),
              width: Math.round(cropW),
              height: Math.round(cropH),
            },
          },
          { resize: { width: 1200 } }
        ],
        { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG }
      );

      onCrop(result.uri);
    } catch (error) {
      console.error('Crop math failed:', error);
      onCrop(imageUri);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!visible || !imageUri) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onCancel} disabled={isProcessing} style={styles.headerButton}>
              <Text style={styles.cancelText}>Huỷ</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Cắt ảnh</Text>
            <TouchableOpacity onPress={handleDone} disabled={isProcessing} style={styles.headerButton}>
              {isProcessing ? <ActivityIndicator color="#4F46E5" size="small" /> : <Text style={styles.doneText}>Xong</Text>}
            </TouchableOpacity>
          </View>

          {/* Interactive Crop Area */}
          <View style={styles.cropContainer}>
            <GestureDetector gesture={composed}>
              <Animated.View style={styles.cropWindow}>
                {imageSize && (
                  <Animated.Image
                    source={{ uri: imageUri }}
                    style={animatedStyle}
                    resizeMode="contain"
                  />
                )}
              </Animated.View>
            </GestureDetector>
          </View>

          {/* Footer Helper */}
          <View style={styles.footer}>
            <Text style={styles.helperText}>Kéo và thu phóng để căn ảnh</Text>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#000',
    zIndex: 10,
  },
  headerButton: {
    padding: 8,
    minWidth: 60,
  },
  cancelText: {
    color: '#fff',
    fontSize: 16,
  },
  doneText: {
    color: '#4F46E5',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cropContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cropWindow: {
    width: CROP_WIDTH,
    height: CROP_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
  },
  footer: {
    paddingBottom: 40,
    paddingTop: 20,
    alignItems: 'center',
  },
  helperText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  }
});
