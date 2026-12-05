import { apiRequest } from './api';

type SignatureResponse = {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
};

export const getUploadSignature = async (folder: string, token: string): Promise<SignatureResponse> => {
  return apiRequest<SignatureResponse>('/uploads/signature', {
    method: 'POST',
    token,
    body: { folder },
  });
};

export const uploadImageToCloudinary = async (
  localUri: string,
  folder: string,
  token: string
): Promise<string> => {
  try {
    // 1. Get signature from backend
    const signatureData = await getUploadSignature(folder, token);
    
    // 2. Prepare FormData
    const formData = new FormData();
    const filename = localUri.split('/').pop() || 'upload.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    
    formData.append('file', {
      uri: localUri,
      name: filename,
      type,
    } as any);
    
    formData.append('api_key', signatureData.apiKey);
    formData.append('timestamp', signatureData.timestamp.toString());
    formData.append('signature', signatureData.signature);
    formData.append('folder', signatureData.folder);

    // 3. Upload directly to Cloudinary
    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`;
    
    const response = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Cloudinary upload failed:', errorData);
      throw new Error('Tải ảnh lên thất bại');
    }

    const data = await response.json();
    return data.secure_url;
  } catch (error: any) {
    console.error('uploadImageToCloudinary error:', error);
    throw new Error(error?.message || 'Lỗi khi tải ảnh lên');
  }
};
