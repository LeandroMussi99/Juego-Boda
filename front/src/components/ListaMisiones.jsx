import { useState, useEffect, useRef } from 'react';
import { Camera, Video, Image as ImageIcon, Check, Loader2, X, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { apiFetch } from '../services/api';
import { validarArchivo, comprimirImagen } from '../services/media';
import styles from './ListaMisiones.module.css';

const ListaMisiones = ({ invitadoId, onMisionCompletada }) => {
  const [misiones, setMisiones] = useState([]);
  const [cargandoMisiones, setCargandoMisiones] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [misionCargando, setMisionCargando] = useState(null);
  const [estadoSubida, setEstadoSubida] = useState('Subiendo prueba...');
  const [misionesCompletadas, setMisionesCompletadas] = useState([]);
  const [misionSeleccionada, setMisionSeleccionada] = useState(null);
  const [pendienteGuardado, setPendienteGuardado] = useState(null);

  const abortRef = useRef(null);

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

  const cancelarSubida = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setMisionCargando(null);
  };

  const guardarCapturaEnBackend = async ({ misionId, puntosMision, urlMultimedia }) => {
    setEstadoSubida('Guardando puntos...');
    await apiFetch('/api/capturas', {
      method: 'POST',
      body: JSON.stringify({
        invitadoId,
        misionId,
        urlMultimedia
      })
    });

    setPendienteGuardado(null);
    setMisionesCompletadas((prev) => (prev.includes(misionId) ? prev : [...prev, misionId]));
    onMisionCompletada(puntosMision);

    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.75 },
      colors: ['#9A8548', '#C4B27E', '#F6F3EA', '#5E7A62']
    });
  };

  const reintentarGuardado = async () => {
    if (!pendienteGuardado) return;
    setMisionCargando(pendienteGuardado.misionId);
    try {
      await guardarCapturaEnBackend(pendienteGuardado);
    } catch (error) {
      if (error.status === 409 || error.status === 400) {
        setMisionesCompletadas((prev) =>
          prev.includes(pendienteGuardado.misionId) ? prev : [...prev, pendienteGuardado.misionId]
        );
        setPendienteGuardado(null);
      }
      alert(error.message || 'Todavía no pudimos guardar. Probá de nuevo en unos segundos.');
    } finally {
      setMisionCargando(null);
    }
  };

  const manejarSubida = async (e, misionId, puntosMision) => {
    const archivoOriginal = e.target.files[0];
    if (!archivoOriginal) return;

    const errorValidacion = validarArchivo(archivoOriginal);
    if (errorValidacion) {
      alert(errorValidacion);
      e.target.value = null;
      return;
    }

    setMisionSeleccionada(null);
    setMisionCargando(misionId);
    setEstadoSubida(
      archivoOriginal.type.startsWith('image/') ? 'Optimizando foto...' : 'Subiendo video...'
    );

    const controller = new AbortController();
    abortRef.current = controller;
    let urlSubida = null;

    try {
      const archivoFinal = await comprimirImagen(archivoOriginal);
      setEstadoSubida('Subiendo prueba...');

      const formData = new FormData();
      formData.append('file', archivoFinal);
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', 'bodapalo/misiones');

      const resCloudinary = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/auto/upload`,
        {
          method: 'POST',
          body: formData,
          signal: controller.signal
        }
      );

      if (!resCloudinary.ok) {
        throw new Error('No se pudo subir el archivo. Revisá tu señal e intentá de nuevo.');
      }

      const dataCloudinary = await resCloudinary.json();
      urlSubida = dataCloudinary.secure_url;

      await guardarCapturaEnBackend({ misionId, puntosMision, urlMultimedia: urlSubida });
    } catch (error) {
      if (error.name === 'AbortError') {
        return; // El usuario tocó Cancelar
      }
      if (error.status === 409 || error.status === 400) {
        setMisionesCompletadas((prev) => (prev.includes(misionId) ? prev : [...prev, misionId]));
        alert(error.message || 'Ya completaste esta misión.');
      } else if (urlSubida) {
        // Cloudinary subió bien pero falló el backend: guardamos para reintentar sin perder la foto
        setPendienteGuardado({ misionId, puntosMision, urlMultimedia: urlSubida });
      } else {
        alert(error.message || 'Hubo un error al subir la prueba.');
      }
    } finally {
      abortRef.current = null;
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
      {/* Overlay bloqueante mientras sube foto o video (ahora con botón Cancelar) */}
      {misionCargando !== null && (
        <div className={styles.overlaySubida}>
          <div className={styles.cajaSubida}>
            <div className={styles.spinner} />
            <h3>{estadoSubida}</h3>
            <p>Por favor, no cierres ni cambies de pantalla.</p>
            <button type="button" onClick={cancelarSubida} className={styles.btnCancelarSubida}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal de reintento si Cloudinary subió pero falló el backend */}
      {pendienteGuardado && misionCargando === null && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalOpciones}>
            <div className={styles.modalHeader}>
              <h3>¡Tu archivo ya se subió!</h3>
            </div>
            <p className={styles.modalSubtitulo}>
              La foto/video ya está a salvo, pero se cortó la señal al sumar tus puntos. Tocá para reintentar sin volver a subirla.
            </p>
            <div className={styles.listaOpciones}>
              <button type="button" onClick={reintentarGuardado} className={styles.opcionBtn}>
                <RefreshCw size={18} />
                <span>Reintentar guardado</span>
              </button>
              <button
                type="button"
                onClick={() => setPendienteGuardado(null)}
                className={`${styles.opcionBtn} ${styles.opcionSecundaria}`}
              >
                <span>Descartar</span>
              </button>
            </div>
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