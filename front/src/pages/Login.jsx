import { useState, useEffect } from 'react';
import { Camera, User, Loader2, Heart, Sparkles } from 'lucide-react';
import { apiFetch, storage, optimizarUrlCloudinary } from '../services/api';
import styles from './Login.module.css';

const Login = ({ alCompletarLogin }) => {
  const [datosIniciales] = useState(() => storage.get('datosRecordadosBoda'));

  const [nombre, setNombre] = useState(datosIniciales?.nombre || '');
  const [numeroMesa, setNumeroMesa] = useState(datosIniciales?.numeroMesa || '');
  const [recordar, setRecordar] = useState(Boolean(datosIniciales));
  const [fotoUrl, setFotoUrl] = useState(datosIniciales?.fotoPerfilUrl || '');

  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`).catch(() => {});
  }, []);

  const manejarSubidaFoto = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    setSubiendoFoto(true);
    try {
      const formData = new FormData();
      formData.append('file', archivo);
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      formData.append('folder', 'bodapalo/perfiles');

      const resCloudinary = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      if (!resCloudinary.ok) throw new Error('Error al subir');
      const dataCloudinary = await resCloudinary.json();
      setFotoUrl(dataCloudinary.secure_url);
    } catch {
      alert('No se pudo subir la selfie. Podés intentar de nuevo o entrar sin foto.');
    } finally {
      setSubiendoFoto(false);
    }
  };

  const manejarIngreso = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !numeroMesa) return;

    setCargando(true);

    try {
      const datosInvitado = await apiFetch('/api/invitados/login', {
        method: 'POST',
        body: JSON.stringify({
          nombre: nombre.trim(),
          numeroMesa: parseInt(numeroMesa, 10),
          fotoPerfilUrl: fotoUrl
        })
      });

      if (recordar) {
        storage.set('datosRecordadosBoda', {
          nombre: nombre.trim(),
          numeroMesa,
          fotoPerfilUrl: datosInvitado.fotoPerfilUrl || ''
        });
      } else {
        storage.remove('datosRecordadosBoda');
      }

      alCompletarLogin(datosInvitado);
    } catch (error) {
      console.error('Error al ingresar:', error);
      alert(error.message || 'No pudimos conectarnos. Esperá unos segundos e intentá de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className={styles.contenedor}>
      <form className={styles.tarjeta} onSubmit={manejarIngreso}>
        <div className={styles.encabezadoBoda}>
          <span className={styles.fecha}>08 · 02 · 2027</span>
          <h1 className={styles.nombresNovios}>Paloma &amp; Thiago</h1>
          <div className={styles.separador}>
            <span className={styles.linea} />
            <Heart size={14} strokeWidth={1.8} className={styles.corazon} />
            <span className={styles.linea} />
          </div>
          <p className={styles.subtitulo}>
            Identificate para sumarte al juego de la boda
          </p>
        </div>

        {/* Selfie / Avatar */}
        <div className={styles.fotoContainer}>
          {fotoUrl ? (
            <img
              src={optimizarUrlCloudinary(fotoUrl, { ancho: 200 })}
              alt="Tu selfie"
              className={styles.fotoPreview}
            />
          ) : (
            <div className={styles.avatarVacio}>
              <User size={38} strokeWidth={1.4} />
            </div>
          )}

          <label className={styles.botonFoto}>
            {subiendoFoto ? (
              <>
                <Loader2 size={15} className={styles.iconoGirando} />
                Cargando selfie...
              </>
            ) : (
              <>
                <Camera size={15} strokeWidth={2} />
                {fotoUrl ? 'Cambiar selfie' : 'Sacarse selfie (opcional)'}
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="user"
              style={{ display: 'none' }}
              onChange={manejarSubidaFoto}
              disabled={subiendoFoto}
            />
          </label>
        </div>

        {/* Inputs */}
        <div className={styles.campos}>
          <input
            type="text"
            placeholder="Nombre o apodo (Ej: Lean Mussi)"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className={styles.input}
            required
          />
          <input
            type="number"
            placeholder="Número de mesa (Ej: 5)"
            value={numeroMesa}
            onChange={(e) => setNumeroMesa(e.target.value)}
            className={styles.input}
            min="1"
            required
          />
        </div>

        <label className={styles.recordarContainer}>
          <input
            type="checkbox"
            checked={recordar}
            onChange={(e) => setRecordar(e.target.checked)}
            className={styles.recordarCheckbox}
          />
          <span>Recordar mis datos</span>
        </label>

        <button
          type="submit"
          disabled={cargando || subiendoFoto}
          className={styles.boton}
        >
          {cargando ? (
            <>
              <Loader2 size={16} className={styles.iconoGirando} />
              Ingresando...
            </>
          ) : (
            <>
              <Sparkles size={16} strokeWidth={2} />
              Entrar al juego
            </>
          )}
        </button>

        <p className={styles.versiculo}>
          “Dios es un Dios de promesas y en nuestra vida Él ha sido fiel.”
        </p>
      </form>
    </div>
  );
};

export default Login;