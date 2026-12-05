import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, FlatList, Dimensions, Platform, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ImageViewerModalProps {
  visible: boolean;
  images: string[];
  initialIndex?: number;
  onClose: () => void;
  fallbackSource?: any;
}

const { width, height } = Dimensions.get('window');

export default function ImageViewerModal({
  visible,
  images,
  initialIndex = 0,
  onClose,
  fallbackSource,
}: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (visible && images.length > 0) {
      setCurrentIndex(Math.min(Math.max(0, initialIndex), images.length - 1));
      setFailedImages({});
    }
  }, [visible, initialIndex, images]);

  const handleScroll = (event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = event.nativeEvent.contentOffset.x / slideSize;
    const roundIndex = Math.round(index);
    if (roundIndex !== currentIndex && roundIndex >= 0 && roundIndex < images.length) {
      setCurrentIndex(roundIndex);
    }
  };

  const renderItem = ({ item }: { item: string }) => {
    const source = fallbackSource && failedImages[item] ? fallbackSource : { uri: item };

    return (
      <View style={{ width, height: height - insets.top - insets.bottom, justifyContent: 'center', alignItems: 'center' }}>
        <Image
          source={source}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          transition={200}
          onError={() => {
            if (!fallbackSource) return;
            setFailedImages((prev) => ({ ...prev, [item]: true }));
          }}
        />
      </View>
    );
  };

  if (!visible || images.length === 0) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black">
        {/* Header Actions */}
        <View 
          className="absolute top-0 left-0 right-0 z-50 flex-row justify-between items-center px-4"
          style={{ paddingTop: Math.max(insets.top, 20), paddingBottom: 16, backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          {images.length > 1 ? (
            <Text className="text-white text-base font-medium">
              {currentIndex + 1} / {images.length}
            </Text>
          ) : (
            <View />
          )}
          
          <TouchableOpacity 
            onPress={onClose}
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
          >
            <X size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Image Gallery */}
        <FlatList
          ref={flatListRef}
          data={images}
          keyExtractor={(item, index) => `${index}-${item}`}
          renderItem={renderItem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          initialScrollIndex={currentIndex}
          getItemLayout={(data, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          onScrollToIndexFailed={(info) => {
            const wait = new Promise(resolve => setTimeout(resolve, 100));
            wait.then(() => {
              flatListRef.current?.scrollToIndex({ index: info.index, animated: true });
            });
          }}
        />
      </View>
    </Modal>
  );
}
