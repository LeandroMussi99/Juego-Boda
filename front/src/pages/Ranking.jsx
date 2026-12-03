import { useState, useEffect } from 'react';
import { Trophy, Medal, User, RefreshCw, X } from 'lucide-react';
import { apiFetch, optimizarUrlCloudinary } from '../services/api';
import styles from './Ranking.module.css';

const Ranking = () => {
  const [ranking, setRanking] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);

  const cargarRanking = async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const data = await apiFetch('/api/invitados/ranking');
      setRanking(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error al cargar ranking:', err);
      setErrorCarga(err.message || 'No pudimos cargar el ranking.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarRanking();
  }, []);

  if (cargando) {
    return <p className={styles.mensajeVacio}>Cargando posiciones...</p>;
  }

  if (errorCarga) {
    return (
      <div className={styles.mensajeVacio}>
        <p>{errorCarga}</p>
        <button
          onClick={cargarRanking}
          style={{
            marginTop: 12,
            padding: '8px 16px',
            borderRadius: 10,
            border: 'none',
            backgroundColor: 'var(--dorado)',
            color: '#fff',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <RefreshCw size={15} /> Reintentar
        </button>
      </div>
    );
  }

  const renderPosicion = (index) => {
    if (index === 0) return <Medal size={24} className={styles.oro} strokeWidth={2} />;
    if (index === 1) return <Medal size={24} className={styles.plata} strokeWidth={2} />;
    if (index === 2) return <Medal size={24} className={styles.bronce} strokeWidth={2} />;
    return <span className={styles.numero}>{index + 1}.</span>;
  };

  return (
    <div className={styles.contenedor}>
      <h2 className={styles.titulo}>
        <Trophy size={24} strokeWidth={1.8} className={styles.iconoTitulo} />
        Top Espías
      </h2>

      {ranking.length === 0 ? (
        <p className={styles.mensajeVacio}>Todavía no hay puntos registrados.</p>
      ) : (
        <div className={styles.lista}>
          {ranking.map((jugador, index) => {
            const esPodio = index < 3;
            const clasePodio =
              index === 0 ? styles.primero :
              index === 1 ? styles.segundo :
              index === 2 ? styles.tercero : '';

            return (
              <div
                key={jugador.id || index}
                className={`${styles.tarjeta} ${esPodio ? styles.tarjetaPodio : ''} ${clasePodio}`}
              >
                <div className={styles.izquierda}>
                  <div className={styles.posicion}>{renderPosicion(index)}</div>

                  {jugador.fotoPerfilUrl ? (
                    <img
                      src={optimizarUrlCloudinary(jugador.fotoPerfilUrl, { ancho: 120 })}
                      alt={jugador.nombre}
                      className={`${styles.avatar} ${styles.avatarClickeable}`}
                      onClick={() =>
                        setFotoAmpliada({
                          url: optimizarUrlCloudinary(jugador.fotoPerfilUrl, { ancho: 1000 }),
                          nombre: jugador.nombre
                        })
                      }
                    />
                  ) : (
                    <div className={styles.avatarPlaceholder}>
                      <User size={20} strokeWidth={1.75} />
                    </div>
                  )}

                  <span className={styles.nombre}>{jugador.nombre}</span>
                </div>

                <span className={styles.puntos}>{jugador.puntos} pts</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Visor de foto de perfil en pantalla completa */}
      {fotoAmpliada && (
        <div className={styles.lightboxOverlay} onClick={() => setFotoAmpliada(null)}>
          <button
            type="button"
            className={styles.lightboxCerrar}
            onClick={() => setFotoAmpliada(null)}
            aria-label="Cerrar imagen"
          >
            <X size={24} />
          </button>
          <div className={styles.lightboxContenido} onClick={(e) => e.stopPropagation()}>
            <img
              src={fotoAmpliada.url}
              alt={fotoAmpliada.nombre}
              className={styles.lightboxImagen}
            />
            <p className={styles.lightboxNombre}>{fotoAmpliada.nombre}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ranking;