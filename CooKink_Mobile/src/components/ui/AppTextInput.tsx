import React, { forwardRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { fonts } from '../../constants/fonts';

export interface AppTextInputProps extends TextInputProps {
  className?: string;
}

export const AppTextInput = forwardRef<TextInput, AppTextInputProps>(
  ({ style, className, ...props }, ref) => {
    return (
      <TextInput
        ref={ref}
        {...props}
        className={className}
        style={[
          {
            fontFamily: fonts.body.regular,
            includeFontPadding: false,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textAlignVertical: props.multiline ? 'top' : 'center',
          },
          style,
          {
            fontFamily: fonts.body.regular,
            fontWeight: 'normal',
            fontStyle: 'normal',
          },
        ]}
      />
    );
  }
);

AppTextInput.displayName = 'AppTextInput';
