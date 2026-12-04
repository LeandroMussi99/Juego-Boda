import { useState, useEffect, useCallback } from 'react';
import { Trophy, Medal, User, Maximize2, Minimize2, Target, Sparkles } from 'lucide-react';
import { apiFetch, optimizarUrlCloudinary } from '../services/api';
import styles from './PantallaGigante.module.css';

const PantallaGigante = () => {
  const [ranking, setRanking] = useState([]);
  const [fotos, setFotos] = useState([]);
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [esFullscreen, setEsFullscreen] = useState(false);

  const urlJuego = window.location.origin;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&color=3D3526&bgcolor=FFFFFF&data=${encodeURIComponent(
    urlJuego
  )}`;

  const esVideo = (url) => {
    if (!url) return false;
    const extensionesVideo = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    return (
      extensionesVideo.some((ext) => url.toLowerCase().includes(ext)) ||
      url.toLowerCase().includes('/video/upload/')
    );
  };

  const cargarDatos = useCallback(async () => {
    try {
      const [dataRanking, dataMuro] = await Promise.all([
        apiFetch('/api/invitados/ranking'),
        apiFetch('/api/capturas/muro')
      ]);
      if (Array.isArray(dataRanking)) setRanking(dataRanking);
      if (Array.isArray(dataMuro)) setFotos(dataMuro);
    } catch (err) {
      console.error('Error al actualizar pantalla:', err);
    }
  }, []);

  // Carga inicial + polling cada 15 segundos
  useEffect(() => {
    cargarDatos();
    const intervalo = setInterval(() => {
      if (!document.hidden) cargarDatos();
    }, 15000);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  const fotoActual = fotos.length > 0 ? fotos[indiceFoto % fotos.length] : null;
  const actualEsVideo = fotoActual ? esVideo(fotoActual.urlMultimedia) : false;

  const avanzarFoto = useCallback(() => {
    if (fotos.length > 1) {
      setIndiceFoto((prev) => (prev + 1) % fotos.length);
    }
  }, [fotos.length]);

  // Avance automático: 7s para fotos, 20s de respaldo para videos
  useEffect(() => {
    if (fotos.length <= 1) return;
    const tiempo = actualEsVideo ? 20000 : 7000;
    const timer = setTimeout(avanzarFoto, tiempo);
    return () => clearTimeout(timer);
  }, [indiceFoto, fotos.length, actualEsVideo, avanzarFoto]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => setEsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const renderPosicion = (index) => {
    if (index === 0) return <Medal size={20} className={styles.oro} strokeWidth={2.2} />;
    if (index === 1) return <Medal size={20} className={styles.plata} strokeWidth={2.2} />;
    if (index === 2) return <Medal size={20} className={styles.bronce} strokeWidth={2.2} />;
    return <span className={styles.numero}>{index + 1}.</span>;
  };

  return (
    <div className={styles.pantalla}>
      <button
        type="button"
        onClick={toggleFullscreen}
        className={styles.btnFullscreen}
        title={esFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
      >
        {esFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>

      {/* COLUMNA IZQUIERDA: CARRUSEL DE FOTOS/VIDEOS EN VIVO */}
      <section className={styles.zonaMedia}>
        {fotoActual ? (
          <>
            <div className={styles.marcoMedia}>
              {actualEsVideo ? (
                <video
                  key={fotoActual.id}
                  src={optimizarUrlCloudinary(fotoActual.urlMultimedia, { esVideo: true })}
                  className={styles.media}
                  autoPlay
                  muted
                  playsInline
                  onEnded={avanzarFoto}
                />
              ) : (
                <img
                  key={fotoActual.id}
                  src={optimizarUrlCloudinary(fotoActual.urlMultimedia, { ancho: 1400 })}
                  alt={fotoActual.descripcionMision}
                  className={styles.media}
                />
              )}
            </div>

            <div className={styles.barraInfo}>
              <div className={styles.autorInfo}>
                {fotoActual.fotoPerfilUrl ? (
                  <img
                    src={optimizarUrlCloudinary(fotoActual.fotoPerfilUrl, { ancho: 120 })}
                    alt={fotoActual.nombreInvitado}
                    className={styles.avatarAutor}
                  />
                ) : (
                  <span className={styles.avatarAutorVacio}>
                    <User size={22} />
                  </span>
                )}
                <div>
                  <p className={styles.nombreAutor}>{fotoActual.nombreInvitado}</p>
                  <p className={styles.misionAutor}>
                    <Target size={15} strokeWidth={2} />
                    <span>{fotoActual.descripcionMision}</span>
                  </p>
                </div>
              </div>

              <span className={styles.contadorFotos}>
                {(indiceFoto % fotos.length) + 1} / {fotos.length}
              </span>
            </div>
          </>
        ) : (
          <div className={styles.esperaMedia}>
            <Sparkles size={44} strokeWidth={1.5} className={styles.iconoDorado} />
            <h2>¡Empieza el juego de la boda!</h2>
            <p>Escaneá el QR, cumplí las misiones secretas y aparecé en la pantalla grande.</p>
          </div>
        )}
      </section>

      {/* COLUMNA DERECHA: ENCABEZADO + TOP 10 + QR */}
      <aside className={styles.zonaLateral}>
        <header className={styles.headerBoda}>
          <span className={styles.fecha}>08 · 02 · 2027</span>
          <h1 className={styles.novios}>Paloma &amp; Thiago</h1>
          <span className={styles.badgeVivo}>
            <span className={styles.puntoVivo} />
            Ranking en vivo
          </span>
        </header>

        <div className={styles.cajaRanking}>
          <div className={styles.tituloRanking}>
            <Trophy size={18} className={styles.iconoDorado} />
            <span>Top Espías</span>
          </div>

          {ranking.length === 0 ? (
            <p className={styles.sinPuntos}>Todavía no hay puntos. ¡Sé el primero!</p>
          ) : (
            <div className={styles.listaRanking}>
              {ranking.slice(0, 10).map((jugador, index) => (
                <div
                  key={jugador.id || index}
                  className={`${styles.filaRanking} ${index === 0 ? styles.filaPrimero : ''}`}
                >
                  <div className={styles.filaIzq}>
                    <span className={styles.pos}>{renderPosicion(index)}</span>
                    {jugador.fotoPerfilUrl ? (
                      <img
                        src={optimizarUrlCloudinary(jugador.fotoPerfilUrl, { ancho: 100 })}
                        alt={jugador.nombre}
                        className={styles.avatarRank}
                      />
                    ) : (
                      <span className={styles.avatarRankVacio}>
                        <User size={15} />
                      </span>
                    )}
                    <span className={styles.nombreRank}>{jugador.nombre}</span>
                  </div>
                  <span className={styles.puntosRank}>{jugador.puntos} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.cajaQR}>
          <img src={qrUrl} alt="QR para sumarse al juego" className={styles.imagenQR} />
          <div className={styles.textoQR}>
            <strong>¡Sumate al juego!</strong>
            <span>Escaneá el QR con tu cámara y competí por el primer puesto.</span>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default PantallaGigante;