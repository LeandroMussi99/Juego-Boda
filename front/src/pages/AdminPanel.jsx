import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Camera,
  CheckCircle2,
  Users,
  User,
  Target,
  Check,
  X,
  UserPlus,
  UserMinus,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Filter
} from 'lucide-react';
import { apiFetch, optimizarUrlCloudinary } from '../services/api';
import styles from './AdminPanel.module.css';

const AdminPanel = ({ adminActual }) => {
  const [vistaActiva, setVistaActiva] = useState('fotos');
  const [jugadores, setJugadores] = useState([]);
  const [capturas, setCapturas] = useState([]);
  const [aprobadas, setAprobadas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);

  const [modal, setModal] = useState(null);
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const [filtroInvitado, setFiltroInvitado] = useState('');

  const cargarDatos = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setErrorCarga(null);
    }
    try {
      const [dataJugadores, dataCapturas, dataAprobadas] = await Promise.all([
        apiFetch('/api/invitados'),
        apiFetch('/api/capturas/pendientes'),
        apiFetch('/api/capturas/aprobadas')
      ]);
      setJugadores(Array.isArray(dataJugadores) ? dataJugadores : []);
      setCapturas(Array.isArray(dataCapturas) ? dataCapturas : []);
      setAprobadas(Array.isArray(dataAprobadas) ? dataAprobadas : []);
      setErrorCarga(null);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      if (!silencioso) {
        setErrorCarga(error.message || 'No se pudieron cargar los datos.');
      }
    } finally {
      if (!silencioso) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    cargarDatos(false);

    const intervalo = setInterval(() => {
      if (!document.hidden) {
        cargarDatos(true);
      }
    }, 15000);

    const alVolverAPestana = () => {
      if (!document.hidden) {
        cargarDatos(true);
      }
    };
    document.addEventListener('visibilitychange', alVolverAPestana);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolverAPestana);
    };
  }, [cargarDatos]);

  const esVideo = (url) => {
    if (!url) return false;
    const extensionesVideo = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    return (
      extensionesVideo.some((ext) => url.toLowerCase().includes(ext)) ||
      url.toLowerCase().includes('/video/upload/')
    );
  };

  // --- LÓGICA DE AGENTES ---
  const solicitarHacerAdmin = (id, nombre) => {
    setModal({
      titulo: 'Ascender a Administrador',
      mensaje: `¿Querés darle permisos de administrador a ${nombre}?`,
      textoConfirmar: 'Sí, ascender',
      esPeligroso: false,
      onConfirmar: async () => {
        try {
          await apiFetch(`/api/invitados/${id}/admin`, { method: 'PUT' });
          setJugadores((prev) => prev.map((j) => (j.id === id ? { ...j, esAdmin: true } : j)));
        } catch (err) {
          alert(err.message || 'Hubo un error al dar permisos.');
        } finally {
          setModal(null);
        }
      }
    });
  };

  const solicitarQuitarAdmin = (id, nombre) => {
    setModal({
      titulo: 'Revocar permisos',
      mensaje: `¿Estás seguro de quitarle el rol de administrador a ${nombre}?`,
      textoConfirmar: 'Quitar permisos',
      esPeligroso: true,
      onConfirmar: async () => {
        try {
          await apiFetch(`/api/invitados/${id}/quitar-admin`, { method: 'PUT' });
          setJugadores((prev) => prev.map((j) => (j.id === id ? { ...j, esAdmin: false } : j)));
        } catch (err) {
          alert(err.message || 'Hubo un error al quitar permisos.');
        } finally {
          setModal(null);
        }
      }
    });
  };

  // --- LÓGICA DE FOTOS ---
  const aprobarFoto = async (captura) => {
    try {
      await apiFetch(`/api/capturas/${captura.id}/aprobar`, { method: 'PUT' });
      setCapturas((prev) => prev.filter((c) => c.id !== captura.id));
      setAprobadas((prev) => [captura, ...prev]);
    } catch (err) {
      alert(err.message || 'Error al aprobar la foto');
    }
  };

  const solicitarRechazarFoto = (id, nombreInvitado, desdeAprobadas = false) => {
    setModal({
      titulo: desdeAprobadas ? 'Eliminar foto aprobada' : 'Rechazar prueba',
      mensaje: `¿Seguro que querés eliminar la prueba de ${nombreInvitado}? Se le restarán los puntos y la misión volverá a quedar pendiente.`,
      textoConfirmar: 'Sí, eliminar',
      esPeligroso: true,
      onConfirmar: async () => {
        try {
          await apiFetch(`/api/capturas/${id}/rechazar`, { method: 'DELETE' });
          if (desdeAprobadas) {
            setAprobadas((prev) => prev.filter((c) => c.id !== id));
          } else {
            setCapturas((prev) => prev.filter((c) => c.id !== id));
          }
        } catch (err) {
          alert(err.message || 'Error al eliminar la foto');
        } finally {
          setModal(null);
        }
      }
    });
  };

  const renderTarjetaCaptura = (captura, esAprobada = false) => {
    const video = esVideo(captura.urlMultimedia);
    const urlOptimizada = optimizarUrlCloudinary(captura.urlMultimedia, {
      esVideo: video,
      ancho: video ? null : 800
    });

    return (
      <div key={captura.id} className={styles.tarjetaFoto}>
        {video ? (
          <video
            src={urlOptimizada}
            className={styles.imagenCaptura}
            controls
            playsInline
            preload="metadata"
          />
        ) : (
          <img
            src={urlOptimizada}
            alt="Misión a revisar"
            loading="lazy"
            className={`${styles.imagenCaptura} ${styles.imagenClickeable}`}
            onClick={() => setFotoAmpliada(urlOptimizada)}
          />
        )}

        <div className={styles.infoCaptura}>
          <p className={styles.misionTexto}>
            <Target size={16} strokeWidth={2} className={styles.iconoInline} />
            <span>{captura.descripcionMision}</span>
          </p>
          <p className={styles.invitadoTexto}>
            <Camera size={14} strokeWidth={2} className={styles.iconoInlineSuave} />
            <span>
              Subida por: <strong>{captura.nombreInvitado}</strong>
            </span>
          </p>

          <div className={styles.accionesFoto}>
            {!esAprobada && (
              <button onClick={() => aprobarFoto(captura)} className={styles.btnAprobar}>
                <Check size={16} strokeWidth={2.5} />
                Aprobar
              </button>
            )}
            <button
              onClick={() => solicitarRechazarFoto(captura.id, captura.nombreInvitado, esAprobada)}
              className={styles.btnRechazar}
            >
              <X size={16} strokeWidth={2.5} />
              {esAprobada ? 'Eliminar' : 'Rechazar'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (cargando) {
    return <p className={styles.cargando}>Cargando panel de control...</p>;
  }

  if (errorCarga) {
    return (
      <div className={styles.mensajeVacio}>
        <AlertTriangle size={28} strokeWidth={1.6} className={styles.iconoVacio} />
        <h3>No pudimos cargar el panel</h3>
        <p>{errorCarga}</p>
        <button onClick={() => cargarDatos(false)} className={styles.btnReintentar}>
          <RefreshCw size={15} /> Reintentar
        </button>
      </div>
    );
  }

  const jugadoresOrdenados = [...jugadores].sort(
    (a, b) => (b.puntosTotales || 0) - (a.puntosTotales || 0)
  );

  const capturasFiltradas = filtroInvitado
    ? capturas.filter((c) => c.nombreInvitado === filtroInvitado)
    : capturas;

  const aprobadasFiltradas = filtroInvitado
    ? aprobadas.filter((c) => c.nombreInvitado === filtroInvitado)
    : aprobadas;

  return (
    <div className={styles.contenedor}>
      <h2 className={styles.titulo}>
        <ShieldCheck size={24} strokeWidth={1.8} className={styles.iconoTitulo} />
        Centro de Control
      </h2>

      {/* PESTAÑAS */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${vistaActiva === 'fotos' ? styles.tabActivo : ''}`}
          onClick={() => setVistaActiva('fotos')}
        >
          <Camera size={15} strokeWidth={2} />
          Pend. ({capturas.length})
        </button>
        <button
          className={`${styles.tab} ${vistaActiva === 'aprobadas' ? styles.tabActivo : ''}`}
          onClick={() => setVistaActiva('aprobadas')}
        >
          <CheckCircle2 size={15} strokeWidth={2} />
          Aprob. ({aprobadas.length})
        </button>
        <button
          className={`${styles.tab} ${vistaActiva === 'agentes' ? styles.tabActivo : ''}`}
          onClick={() => setVistaActiva('agentes')}
        >
          <Users size={15} strokeWidth={2} />
          Gente ({jugadores.length})
        </button>
      </div>

      {/* FILTRO POR INVITADO (ORDENADO POR RANKING) */}
      {vistaActiva !== 'agentes' && (
        <div className={styles.barraFiltro}>
          <Filter size={16} strokeWidth={2} className={styles.iconoFiltro} />
          <select
            value={filtroInvitado}
            onChange={(e) => setFiltroInvitado(e.target.value)}
            className={styles.selectFiltro}
            aria-label="Filtrar por invitado"
          >
            <option value="">Todos los invitados</option>
            {jugadoresOrdenados.map((j, idx) => (
              <option key={j.id} value={j.nombre}>
                #{idx + 1} {j.nombre} ({j.puntosTotales || 0} pts)
              </option>
            ))}
          </select>
          {filtroInvitado && (
            <button
              type="button"
              onClick={() => setFiltroInvitado('')}
              className={styles.btnLimpiarFiltro}
              aria-label="Limpiar filtro"
            >
              <X size={15} />
            </button>
          )}
        </div>
      )}

      {/* VISTA 1: PENDIENTES */}
      {vistaActiva === 'fotos' && (
        <div className={styles.gridFotos}>
          {capturasFiltradas.length === 0 ? (
            <div className={styles.mensajeVacio}>
              <Sparkles size={28} strokeWidth={1.6} className={styles.iconoVacio} />
              <h3>{filtroInvitado ? 'Sin pendientes de este invitado' : '¡Todo al día!'}</h3>
              <p>
                {filtroInvitado
                  ? `${filtroInvitado} no tiene pruebas pendientes de revisión.`
                  : 'No hay misiones pendientes de revisión.'}
              </p>
            </div>
          ) : (
            capturasFiltradas.map((captura) => renderTarjetaCaptura(captura, false))
          )}
        </div>
      )}

      {/* VISTA 2: APROBADAS */}
      {vistaActiva === 'aprobadas' && (
        <div className={styles.gridFotos}>
          {aprobadasFiltradas.length === 0 ? (
            <div className={styles.mensajeVacio}>
              <Camera size={28} strokeWidth={1.6} className={styles.iconoVacio} />
              <h3>Sin fotos aprobadas</h3>
              <p>
                {filtroInvitado
                  ? `${filtroInvitado} todavía no tiene pruebas aprobadas.`
                  : 'Las pruebas que apruebes van a aparecer acá.'}
              </p>
            </div>
          ) : (
            aprobadasFiltradas.map((captura) => renderTarjetaCaptura(captura, true))
          )}
        </div>
      )}

      {/* VISTA 3: GESTIÓN DE INVITADOS */}
      {vistaActiva === 'agentes' && (
        <div className={styles.tarjeta}>
          <h3 className={styles.subtitulo}>Gestión de Permisos</h3>
          <div className={styles.listaJugadores}>
            {jugadores.map((jugador) => (
              <div key={jugador.id} className={styles.filaJugador}>
                <div className={styles.infoPerfil}>
                  {jugador.fotoPerfilUrl ? (
                    <img
                      src={optimizarUrlCloudinary(jugador.fotoPerfilUrl, { ancho: 120 })}
                      alt={jugador.nombre}
                      className={styles.avatar}
                    />
                  ) : (
                    <div className={styles.avatarVacio}>
                      <User size={18} strokeWidth={1.75} />
                    </div>
                  )}
                  <div>
                    <p className={styles.textoNombre}>{jugador.nombre}</p>
                    <p className={styles.textoMesa}>Mesa {jugador.numeroMesa}</p>
                  </div>
                </div>

                {jugador.esAdmin ? (
                  <button
                    onClick={() => solicitarQuitarAdmin(jugador.id, jugador.nombre)}
                    disabled={jugador.id === adminActual.id}
                    className={
                      jugador.id === adminActual.id ? styles.btnDeshabilitado : styles.btnQuitarAdmin
                    }
                  >
                    {jugador.id === adminActual.id ? (
                      'Tú (Admin)'
                    ) : (
                      <>
                        <UserMinus size={14} strokeWidth={2} />
                        Quitar
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => solicitarHacerAdmin(jugador.id, jugador.nombre)}
                    className={styles.btnHacerAdmin}
                  >
                    <UserPlus size={14} strokeWidth={2} />
                    Hacer Admin
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN */}
      {modal && (
        <div className={styles.modalOverlay} onClick={() => setModal(null)}>
          <div className={styles.modalCaja} onClick={(e) => e.stopPropagation()}>
            <div className={`${styles.modalIcono} ${modal.esPeligroso ? styles.modalIconoPeligro : ''}`}>
              <AlertTriangle size={24} strokeWidth={1.8} />
            </div>
            <h3 className={styles.modalTitulo}>{modal.titulo}</h3>
            <p className={styles.modalMensaje}>{modal.mensaje}</p>
            <div className={styles.modalBotones}>
              <button className={styles.btnModalCancelar} onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button
                className={modal.esPeligroso ? styles.btnModalPeligro : styles.btnModalConfirmar}
                onClick={modal.onConfirmar}
              >
                {modal.textoConfirmar}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISOR DE FOTO EN PANTALLA COMPLETA */}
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
          <img
            src={fotoAmpliada}
            alt="Vista completa"
            className={styles.lightboxImagen}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default AdminPanel;