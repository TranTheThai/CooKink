import React, { useEffect, useState } from 'react';
import {
  Image,
  type ImageProps,
  type ImageSourcePropType,
} from 'react-native';
import { cloudinaryUrl, type CloudinaryTransform } from '../../utils/cloudinary';

export const RECIPE_PLACEHOLDER_IMAGE = require('../../../assets/placeholderImg.png') as ImageSourcePropType;

type RecipeImageProps = Omit<ImageProps, 'source'> & {
  sourceUri?: string | null;
  transform?: CloudinaryTransform;
  className?: string;
};

export default function RecipeImage({
  sourceUri,
  transform,
  onError,
  ...props
}: RecipeImageProps) {
  const normalizedSource = typeof sourceUri === 'string' ? sourceUri.trim() : '';
  const remoteUri = normalizedSource ? cloudinaryUrl(normalizedSource, transform) : '';
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const shouldUseRemote = Boolean(remoteUri) && failedUri !== remoteUri;

  useEffect(() => {
    setFailedUri(null);
  }, [remoteUri]);

  return (
    <Image
      {...props}
      source={shouldUseRemote ? { uri: remoteUri } : RECIPE_PLACEHOLDER_IMAGE}
      onError={(event) => {
        if (shouldUseRemote) setFailedUri(remoteUri);
        onError?.(event);
      }}
    />
  );
}
