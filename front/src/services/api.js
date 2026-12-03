const API_URL = import.meta.env.VITE_API_URL;

export async function apiFetch(path, options = {}) {
  const { timeout = 25000, ...fetchOptions } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const headers = { ...(fetchOptions.headers || {}) };
    const sesion = storage.get("invitadoBoda");
    if (sesion?.token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${sesion.token}`;
    }
    if (
      fetchOptions.body &&
      !(fetchOptions.body instanceof FormData) &&
      !headers["Content-Type"]
    ) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const data = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const error = new Error(
        data?.error || `Error del servidor (${res.status})`,
      );
      error.status = res.status;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        "El servidor tardó demasiado en responder. Intentá de nuevo.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Helper seguro para localStorage.
 */
export const storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

/**
 * Transforma URLs de Cloudinary para convertir automáticamente HEIC/HEVC de iPhone
 * a formatos compatibles en todos los celulares y PCs (f_auto, q_auto).
 */
export function optimizarUrlCloudinary(
  url,
  { esVideo = false, ancho = null } = {},
) {
  if (
    !url ||
    !url.includes("res.cloudinary.com") ||
    !url.includes("/upload/")
  ) {
    return url;
  }
  const transformaciones = esVideo
    ? "f_mp4,vc_h264,q_auto"
    : `f_auto,q_auto${ancho ? `,w_${ancho},c_limit` : ""}`;

  return url.replace("/upload/", `/upload/${transformaciones}/`);
}
