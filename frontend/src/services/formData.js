/** Ubah data URL (hasil resize gambar di browser) menjadi Blob untuk diunggah. */
export function dataUrlToBlob(dataUrl) {
  const [meta, b64] = dataUrl.split(',');
  const mime = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Siapkan payload multipart/form-data: field gambar bernama `image` (diterima Multer).
 * `data.image` berisi URL gambar lama atau data URL gambar baru; null = gambar dihapus.
 * Nilai boolean dikirim '1'/'0', array/objek dikirim sebagai JSON string.
 */
export function withImage(data) {
  const fd = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (key === 'image' || value === undefined || value === null) return;
    if (typeof value === 'boolean') fd.append(key, value ? '1' : '0');
    else if (typeof value === 'object') fd.append(key, JSON.stringify(value));
    else fd.append(key, value);
  });
  if (typeof data.image === 'string' && data.image.startsWith('data:')) {
    fd.append('image', dataUrlToBlob(data.image), 'upload.jpg');
  } else if (!data.image) {
    fd.append('removeImage', '1');
  }
  return fd;
}
