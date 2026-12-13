const MAX_IMAGE_SIDE = 2400;

export async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const { naturalWidth: width, naturalHeight: height } = image;
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);

    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    return { dataUrl: canvas.toDataURL(type, 0.92), width };
  } finally {
    URL.revokeObjectURL(url);
  }
}
