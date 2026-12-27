import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export interface UploadedStoreLogo {
  url: string;
  path: string;
}

export async function uploadStoreLogo(storeId: string, file: File): Promise<UploadedStoreLogo> {
  if (!storeId) throw new Error('Store account not found.');
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Choose a PNG, JPG, WEBP, or GIF image.');
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error('Logo image must be 2 MB or smaller.');
  }

  const path = `stores/${storeId}/brand/logo-${Date.now()}`;
  const logoRef = ref(storage, path);
  await uploadBytes(logoRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=3600',
  });
  const url = await getDownloadURL(logoRef);
  return { url, path };
}

export async function deleteStoreLogoObject(path: string): Promise<void> {
  if (!path) return;
  try {
    await deleteObject(ref(storage, path));
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code !== 'storage/object-not-found') throw error;
  }
}
