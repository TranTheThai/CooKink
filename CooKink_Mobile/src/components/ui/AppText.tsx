import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { fonts } from '../../constants/fonts';

export type FontVariant = 'body' | 'heading' | 'brand' | 'fallback' | 'title' | 'subtitle' | 'caption' | 'label' | 'display';
export type FontWeight = 'regular' | 'medium' | 'semiBold' | 'bold' | 'extraBold' | 'black';

export interface AppTextProps extends TextProps {
  variant?: FontVariant;
  weight?: FontWeight;
  className?: string;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  weight = 'regular',
  style,
  className,
  color,
  align,
  children,
  ...props
}) => {
  // Get the appropriate font family based on variant and weight
  // Provide fallback logic if a weight doesn't exist for a variant
  const getFontFamily = () => {
    switch (variant) {
      case 'heading':
      case 'title':
      case 'display':
        return fonts.heading[weight as keyof typeof fonts.heading] || fonts.heading.bold;
      case 'brand':
        return fonts.brand[weight as keyof typeof fonts.brand] || fonts.brand.bold;
      case 'fallback':
        return fonts.fallback[weight as keyof typeof fonts.fallback] || fonts.fallback.regular;
      case 'subtitle':
      case 'caption':
      case 'label':
      case 'body':
      default:
        return fonts.body[weight as keyof typeof fonts.body] || fonts.body.regular;
    }
  };

  const fontFamily = getFontFamily();

  return (
    <Text
      {...props}
      className={className}
      style={[
        {
          fontFamily,
          fontWeight: 'normal',
          fontStyle: 'normal',
          includeFontPadding: false,
          ...(color ? { color } : {}),
          ...(align ? { textAlign: align } : {}),
        },
        style,
        {
          fontFamily,
          fontWeight: 'normal',
          fontStyle: 'normal',
        },
      ]}
    >
      {children}
    </Text>
  );
};
