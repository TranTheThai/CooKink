export type SharePlatform = 'facebook' | 'x' | 'telegram';

export type SharePayload = {
  type: 'post' | 'recipe';
  id: string;
  slug?: string;
  title: string;
  description?: string;
  coverImage?: string;
  authorName?: string;
  createdAt?: string;
  url: string;
};

export async function copyShareLink(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  }
}
