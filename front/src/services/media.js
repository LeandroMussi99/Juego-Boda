const MAX_VIDEO_MB = 80;
const MAX_IMAGEN_MB = 15;

export function validarArchivo(archivo) {
  if (!archivo) return 'No se seleccionó ningún archivo.';

  const esVideo = archivo.type.startsWith('video/');
  const limiteMB = esVideo ? MAX_VIDEO_MB : MAX_IMAGEN_MB;
  const pesoMB = archivo.size / (1024 * 1024);

  if (pesoMB > limiteMB) {
    return esVideo
      ? `El video pesa ${pesoMB.toFixed(1)} MB (máximo ${MAX_VIDEO_MB} MB). Probá grabar uno más cortito (10–15 seg).`
      : `La foto pesa demasiado (${pesoMB.toFixed(1)} MB). Probá con otra imagen.`;
  }

  return null;
}

export async function comprimirImagen(archivo, maxLado = 1600, calidad = 0.8) {
  if (!archivo || !archivo.type.startsWith('image/')) {
    return archivo;
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;
      if (width <= maxLado && height <= maxLado && archivo.size < 600 * 1024) {
        resolve(archivo);
        return;
      }

      if (width > height && width > maxLado) {
        height = Math.round((height * maxLado) / width);
        width = maxLado;
      } else if (height >= width && height > maxLado) {
        width = Math.round((width * maxLado) / height);
        height = maxLado;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(archivo);
            return;
          }
          const nombreBase = archivo.name.replace(/\.[^/.]+$/, '');
          resolve(new File([blob], `${nombreBase}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        calidad
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(archivo); 
    };

    img.src = url;
  });
}