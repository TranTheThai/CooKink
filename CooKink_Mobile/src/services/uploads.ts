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
    // ignore
  }
  throw new Error(message);
};

const buildFilePart = (uri: string) => {
  const name = uri.split('/').pop() || `upload-${Date.now()}.jpg`;
  const ext = name.split('.').pop()?.toLowerCase() || 'jpg';
  const normalized = ext === 'jpg' ? 'jpeg' : ext;
  const type = `image/${normalized}`;
  return { uri, name, type } as any;
};

export const uploadToCloudinary = async (
  uri: string,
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
  form.append('file', buildFilePart(uri));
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
