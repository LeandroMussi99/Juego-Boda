import { useState, useEffect } from 'react';
import { Camera, Video, Image as ImageIcon, Check, Loader2, X, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { apiFetch } from '../services/api';
import styles from './ListaMisiones.module.css';

const ListaMisiones = ({ invitadoId, onMisionCompletada }) => {
  const [misiones, setMisiones] = useState([]);
  const [cargandoMisiones, setCargandoMisiones] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [misionCargando, setMisionCargando] = useState(null);
  const [misionesCompletadas, setMisionesCompletadas] = useState([]);
  const [misionSeleccionada, setMisionSeleccionada] = useState(null);

  const cargarMisiones = async () => {
    setCargandoMisiones(true);
    setErrorCarga(null);
    try {
      const [datosMisiones, datosCompletadas] = await Promise.all([
        apiFetch('/api/misiones'),
        apiFetch(`/api/capturas/completadas/${invitadoId}`)
      ]);
      setMisiones(Array.isArray(datosMisiones) ? datosMisiones : []);
      setMisionesCompletadas(Array.isArray(datosCompletadas) ? datosCompletadas : []);
    } catch (err) {
      console.error('Error al cargar misiones:', err);
      setErrorCarga(err.message || 'No pudimos cargar las misiones.');
    } finally {
      setCargandoMisiones(false);
    }
  };

  useEffect(() => {
    cargarMisiones();
  }, [invitadoId]);

  const manejarSubida = async (e, misionId, puntosMision) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    setMisionSeleccionada(null);
    setMisionCargando(misionId);

    try {
      const formData = new FormData();
      formData.append('file', archivo);
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

      const resCloudinary = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/auto/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      if (!resCloudinary.ok) {
        throw new Error('No se pudo subir el archivo. Revisá tu señal e intentá de nuevo.');
      }
      const dataCloudinary = await resCloudinary.json();

      await apiFetch('/api/capturas', {
        method: 'POST',
        body: JSON.stringify({
          invitadoId,
          misionId,
          urlMultimedia: dataCloudinary.secure_url
        })
      });

      setMisionesCompletadas((prev) => (prev.includes(misionId) ? prev : [...prev, misionId]));
      onMisionCompletada(puntosMision);

      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.75 },
        colors: ['#9A8548', '#C4B27E', '#F6F3EA', '#5E7A62']
      });
    } catch (error) {
      if (error.status === 409 || error.status === 400) {
        setMisionesCompletadas((prev) => (prev.includes(misionId) ? prev : [...prev, misionId]));
      }
      alert(error.message || 'Hubo un error al subir la prueba.');
    } finally {
      setMisionCargando(null);
      e.target.value = null;
    }
  };

  if (cargandoMisiones) {
    return <p style={{ textAlign: 'center' }}>Cargando misiones secretas...</p>;
  }

  if (errorCarga) {
    return (
      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <p>{errorCarga}</p>
        <button
          onClick={cargarMisiones}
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

  const totalMisiones = misiones.length;
  const cantidadCompletadas = misionesCompletadas.length;
  const porcentaje = totalMisiones > 0 ? Math.round((cantidadCompletadas / totalMisiones) * 100) : 0;

  const misionesOrdenadas = [...misiones].sort((a, b) => {
    const aCompletada = misionesCompletadas.includes(a.id);
    const bCompletada = misionesCompletadas.includes(b.id);
    return Number(aCompletada) - Number(bCompletada);
  });

  return (
    <div className={styles.contenedor}>
      {/* Overlay bloqueante mientras sube foto o video */}
      {misionCargando !== null && (
        <div className={styles.overlaySubida}>
          <div className={styles.cajaSubida}>
            <div className={styles.spinner} />
            <h3>Subiendo prueba...</h3>
            <p>Por favor, no cierres ni cambies de pantalla.</p>
          </div>
        </div>
      )}

      {/* Modal selector: Foto, Video o Galería */}
      {misionSeleccionada && (
        <div className={styles.modalOverlay} onClick={() => setMisionSeleccionada(null)}>
          <div className={styles.modalOpciones} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>¿Cómo querés subir tu prueba?</h3>
              <button
                type="button"
                className={styles.btnCerrarModal}
                onClick={() => setMisionSeleccionada(null)}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <p className={styles.modalSubtitulo}>{misionSeleccionada.descripcion}</p>

            <div className={styles.listaOpciones}>
              <label className={styles.opcionBtn}>
                <Camera size={20} strokeWidth={2} />
                <span>Sacar foto ahora</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={(e) => manejarSubida(e, misionSeleccionada.id, misionSeleccionada.puntos)}
                />
              </label>

              <label className={styles.opcionBtn}>
                <Video size={20} strokeWidth={2} />
                <span>Grabar video ahora</span>
                <input
                  type="file"
                  accept="video/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={(e) => manejarSubida(e, misionSeleccionada.id, misionSeleccionada.puntos)}
                />
              </label>

              <label className={`${styles.opcionBtn} ${styles.opcionSecundaria}`}>
                <ImageIcon size={20} strokeWidth={2} />
                <span>Elegir de la galería</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  style={{ display: 'none' }}
                  onChange={(e) => manejarSubida(e, misionSeleccionada.id, misionSeleccionada.puntos)}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Barra de progreso */}
      <div className={styles.progresoContainer}>
        <div className={styles.progresoHeader}>
          <span>Tu progreso</span>
          <strong>{cantidadCompletadas} / {totalMisiones} ({porcentaje}%)</strong>
        </div>
        <div className={styles.barraFondo}>
          <div className={styles.barraRelleno} style={{ width: `${porcentaje}%` }} />
        </div>
      </div>

      {/* Lista de misiones */}
      {misionesOrdenadas.map((mision) => {
        const estaCargando = misionCargando === mision.id;
        const estaCompletada = misionesCompletadas.includes(mision.id);

        return (
          <div
            key={mision.id}
            className={`${styles.tarjeta} ${estaCompletada ? styles.tarjetaCompletada : ''}`}
          >
            <div className={styles.infoMision}>
              <span className={`${styles.descripcion} ${estaCompletada ? styles.descripcionCompletada : ''}`}>
                {mision.descripcion}
              </span>
            </div>

            <div className={styles.acciones}>
              <span className={styles.puntos}>{mision.puntos} pts</span>

              {estaCompletada ? (
                <span className={`${styles.botonLabel} ${styles.botonCompletado}`}>
                  <Check size={15} strokeWidth={2.5} /> Lista
                </span>
              ) : (
                <button
                  type="button"
                  className={`${styles.botonLabel} ${estaCargando ? styles.botonCargando : ''}`}
                  onClick={() => setMisionSeleccionada(mision)}
                  disabled={misionCargando !== null}
                >
                  {estaCargando ? (
                    <><Loader2 size={15} /> Subiendo</>
                  ) : (
                    <><Camera size={15} strokeWidth={2} /> Cumplir</>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ListaMisiones;