const MAX_SIDE = 1600;

/**
 * Makes a phone camera photo smaller before upload: at most 1600px on the
 * long side, saved as JPEG. A 4 MB photo usually becomes ~300 KB, which
 * uploads quickly on mobile data and is still easy to read.
 * PDFs, and anything that can't be read as an image, are returned unchanged.
 */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) return file;

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob || blob.size >= file.size) return file;

  const name = file.name.replace(/\.[^.]+$/, '') || 'id-proof';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}
