import { useState, useEffect } from 'react';
import { Trophy, Medal, User } from 'lucide-react';
import styles from './Ranking.module.css';

const Ranking = () => {
  const [ranking, setRanking] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/invitados/ranking`)
      .then((res) => res.json())
      .then((data) => {
        setRanking(data);
        setCargando(false);
      })
      .catch((err) => {
        console.error('Error al cargar ranking:', err);
        setCargando(false);
      });
  }, []);

  if (cargando) {
    return <p className={styles.mensajeVacio}>Cargando posiciones...</p>;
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
                key={index}
                className={`${styles.tarjeta} ${esPodio ? styles.tarjetaPodio : ''} ${clasePodio}`}
              >
                <div className={styles.izquierda}>
                  <div className={styles.posicion}>{renderPosicion(index)}</div>

                  {jugador.fotoPerfilUrl ? (
                    <img
                      src={jugador.fotoPerfilUrl}
                      alt={jugador.nombre}
                      className={styles.avatar}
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
    </div>
  );
};

export default Ranking;