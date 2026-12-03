import { useState, useEffect, useCallback } from 'react';
import { Images, Play, X, RefreshCw, Sparkles, Target, User } from 'lucide-react';
import { apiFetch, optimizarUrlCloudinary } from '../services/api';
import styles from './Muro.module.css';

const Muro = () => {
  const [fotos, setFotos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [itemAmpliado, setItemAmpliado] = useState(null);

  const esVideo = (url) => {
    if (!url) return false;
    const extensionesVideo = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    return (
      extensionesVideo.some((ext) => url.toLowerCase().includes(ext)) ||
      url.toLowerCase().includes('/video/upload/')
    );
  };

  const cargarMuro = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setErrorCarga(null);
    }
    try {
      const data = await apiFetch('/api/capturas/muro');
      setFotos(Array.isArray(data) ? data : []);
      setErrorCarga(null);
    } catch (err) {
      console.error('Error al cargar el muro:', err);
      if (!silencioso) {
        setErrorCarga(err.message || 'No pudimos cargar el muro.');
      }
    } finally {
      if (!silencioso) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    cargarMuro(false);

    const intervalo = setInterval(() => {
      if (!document.hidden) {
        cargarMuro(true);
      }
    }, 20000);

    const alVolverAPestana = () => {
      if (!document.hidden) {
        cargarMuro(true);
      }
    };
    document.addEventListener('visibilitychange', alVolverAPestana);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolverAPestana);
    };
  }, [cargarMuro]);

  if (cargando) {
    return <p className={styles.mensajeVacio}>Cargando recuerdos de la fiesta...</p>;
  }

  if (errorCarga) {
    return (
      <div className={styles.mensajeVacio}>
        <p>{errorCarga}</p>
        <button onClick={() => cargarMuro(false)} className={styles.btnReintentar}>
          <RefreshCw size={15} /> Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className={styles.contenedor}>
      <div className={styles.encabezado}>
        <h2 className={styles.titulo}>
          <Images size={24} strokeWidth={1.8} className={styles.iconoTitulo} />
          Muro de la Boda
        </h2>
        <p className={styles.subtitulo}>Las mejores pruebas hasta ahora</p>
      </div>

      {fotos.length === 0 ? (
        <div className={styles.cajaVacia}>
          <Sparkles size={28} strokeWidth={1.6} className={styles.iconoTitulo} />
          <h3>Todavía no hay fotos en el muro</h3>
          <p>¡Cumplí una misión y estrená la galería de la fiesta!</p>
        </div>
      ) : (
        <div className={styles.grilla}>
          {fotos.map((item) => {
            const video = esVideo(item.urlMultimedia);
            const urlMiniatura = optimizarUrlCloudinary(item.urlMultimedia, {
              esVideo: video,
              ancho: video ? null : 500
            });

            return (
              <div
                key={item.id}
                className={styles.card}
                onClick={() =>
                  setItemAmpliado({
                    ...item,
                    video,
                    urlGrande: video
                      ? urlMiniatura
                      : optimizarUrlCloudinary(item.urlMultimedia, { ancho: 800 })
                  })
                }
              >
                <div className={styles.mediaWrapper}>
                  {video ? (
                    <>
                      <video
                        src={urlMiniatura}
                        className={styles.media}
                        muted
                        playsInline
                        preload="metadata"
                      />
                      <span className={styles.badgeVideo}>
                        <Play size={14} fill="#ffffff" />
                      </span>
                    </>
                  ) : (
                    <img
                      src={urlMiniatura}
                      alt={item.descripcionMision}
                      loading="lazy"
                      className={styles.media}
                    />
                  )}
                </div>

                <div className={styles.pieCard}>
                  {item.fotoPerfilUrl ? (
                    <img
                      src={optimizarUrlCloudinary(item.fotoPerfilUrl, { ancho: 80 })}
                      alt={item.nombreInvitado}
                      className={styles.miniAvatar}
                    />
                  ) : (
                    <span className={styles.miniAvatarVacio}>
                      <User size={12} />
                    </span>
                  )}
                  <span className={styles.nombreInvitado}>{item.nombreInvitado}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visor en pantalla completa */}
      {itemAmpliado && (
        <div className={styles.lightboxOverlay} onClick={() => setItemAmpliado(null)}>
          <button
            type="button"
            className={styles.lightboxCerrar}
            onClick={() => setItemAmpliado(null)}
            aria-label="Cerrar"
          >
            <X size={24} />
          </button>

          <div className={styles.lightboxContenido} onClick={(e) => e.stopPropagation()}>
            {itemAmpliado.video ? (
              <video
                src={itemAmpliado.urlGrande}
                className={styles.lightboxMedia}
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={itemAmpliado.urlGrande}
                alt={itemAmpliado.descripcionMision}
                className={styles.lightboxMedia}
              />
            )}

            <div className={styles.lightboxInfo}>
              <p className={styles.lightboxAutor}>{itemAmpliado.nombreInvitado}</p>
              <p className={styles.lightboxMision}>
                <Target size={14} strokeWidth={2} />
                <span>{itemAmpliado.descripcionMision}</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Muro;