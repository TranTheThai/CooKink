import api from './api';

interface SignatureResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
}

const ensureOk = async (response: Response) => {
  if (response.ok) return;
  let message = 'Upload failed';
  try {
    const data = await response.json();
    message = data?.error?.message || data?.message || message;
  } catch {
    // ignore JSON parse errors
  }
  throw new Error(message);
};

export const uploadToCloudinary = async (
  file: File,
  token: string,
  folder = 'cookink/recipes'
) => {
  const signatureRes = await api.post<SignatureResponse>(
    '/uploads/signature',
    { folder },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  const { timestamp, signature, apiKey, cloudName } = signatureRes.data;

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  await ensureOk(uploadRes);
  const data = await uploadRes.json();
  return data?.secure_url as string;
};
