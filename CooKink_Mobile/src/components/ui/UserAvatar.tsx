import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { cloudinaryUrl, cloudinaryPresets } from '../../utils/cloudinary';
import { useTheme } from '../../context/ThemeContext';

type UserAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export type UserAvatarProps = {
  src?: string | null;
  name?: string;
  size?: UserAvatarSize | number;
  isPremium?: boolean;
  showCrown?: boolean;
  style?: StyleProp<ViewStyle>;
};

const getAvatarSize = (size: UserAvatarSize | number) => {
  if (typeof size === 'number') return size;
  switch (size) {
    case 'sm':
      return 20;
    case 'lg':
      return 56;
    case 'xl':
      return 80;
    case 'md':
    default:
      return 44;
  }
};

const avatarPlaceholderImg = require('../../../assets/user/avatarPlaceholderImg.png');

const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  size = 'md',
  isPremium,
  showCrown = true,
  style,
}) => {
  const avatarSize = getAvatarSize(size);
  const [imageError, setImageError] = useState(false);
  const normalizedSrcRaw = typeof src === 'string' ? src.trim() : '';
  const normalizedSrc = normalizedSrcRaw
    ? cloudinaryUrl(normalizedSrcRaw, cloudinaryPresets.thumb)
    : '';
  const avatarSource = normalizedSrc && !imageError ? { uri: normalizedSrc } : avatarPlaceholderImg;
  const accessibilityLabel = typeof name === 'string' && name.trim() ? name.trim() : 'User avatar';

  const { isDark } = useTheme();

  const borderWidth = 1.5;
  const gap = 1.5;
  const gradientSize = avatarSize + borderWidth * 2;
  const imageSize = isPremium ? avatarSize - gap * 2 : avatarSize;
  const crownSize = avatarSize >= 56 ? 24 : avatarSize >= 44 ? 18 : 14;

  useEffect(() => {
    setImageError(false);
  }, [normalizedSrc]);

  if (isPremium) {
    return (
      <View style={[styles.container, { width: avatarSize, height: avatarSize }, style]}>
        <LinearGradient
          colors={['#8B7CFF', '#C77DFF', '#FF7AC8']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.gradientBorder,
            styles.premiumGlow,
            {
              position: 'absolute',
              top: -borderWidth,
              left: -borderWidth,
              width: gradientSize,
              height: gradientSize,
              borderRadius: gradientSize / 2,
            },
          ]}
        >
          <View
            style={[
              styles.innerBackground,
              {
                backgroundColor: isDark ? '#0f172a' : '#FFFFFF',
                width: avatarSize,
                height: avatarSize,
                borderRadius: avatarSize / 2,
              },
            ]}
          >
            <Image
              source={avatarSource}
              style={{
                width: imageSize,
                height: imageSize,
                borderRadius: imageSize / 2,
              }}
              resizeMode="cover"
              accessibilityLabel={accessibilityLabel}
              onError={() => {
                if (normalizedSrc) setImageError(true);
              }}
            />
          </View>
        </LinearGradient>

        {showCrown ? (
          <View
            style={[
              styles.crownContainer,
              {
                top: -crownSize * 0.6,
                left: -crownSize * 0.7,
                transform: [{ rotate: '-47deg' }],
              },
            ]}
          >
            <Image
              source={require('../../../assets/crownPremium.png')}
              style={{
                width: crownSize * 1.7,
                height: crownSize * 1.7,
              }}
              resizeMode="contain"
            />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: avatarSize, height: avatarSize }, style]}>
      <Image
        source={avatarSource}
        style={{
          width: avatarSize,
          height: avatarSize,
          borderRadius: avatarSize / 2,
        }}
        resizeMode="cover"
        accessibilityLabel={accessibilityLabel}
        onError={() => {
          if (normalizedSrc) setImageError(true);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientBorder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerBackground: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  crownContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D946EF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.5,
    shadowRadius: 3.84,
    elevation: 5,
  },
  premiumGlow: {
    shadowColor: '#C77DFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default UserAvatar;
