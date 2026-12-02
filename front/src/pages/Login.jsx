import { useState } from 'react';
import { Camera, User, Loader2, Heart, Sparkles } from 'lucide-react';
import styles from './Login.module.css';

const Login = ({ alCompletarLogin }) => {
  const datosGuardados = JSON.parse(localStorage.getItem('datosRecordadosBoda')) || null;

  const [nombre, setNombre] = useState(datosGuardados?.nombre || '');
  const [numeroMesa, setNumeroMesa] = useState(datosGuardados?.numeroMesa || '');
  const [recordar, setRecordar] = useState(Boolean(datosGuardados));
  const [fotoUrl, setFotoUrl] = useState(datosGuardados?.fotoPerfilUrl || '');

  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [cargando, setCargando] = useState(false);

  const manejarSubidaFoto = async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;

    setSubiendoFoto(true);
    try {
      const formData = new FormData();
      formData.append('file', archivo);
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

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
      alert('Hubo un error al subir la foto. Podés intentar de nuevo o entrar sin foto.');
    } finally {
      setSubiendoFoto(false);
    }
  };

  const manejarIngreso = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !numeroMesa) return;

    setCargando(true);

    try {
      const respuesta = await fetch(`${import.meta.env.VITE_API_URL}/api/invitados/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombre.trim(),
          numeroMesa: parseInt(numeroMesa),
          fotoPerfilUrl: fotoUrl
        })
      });

      if (!respuesta.ok) throw new Error('Error al conectar');

      const datosInvitado = await respuesta.json();

      if (recordar) {
        localStorage.setItem(
          'datosRecordadosBoda',
          JSON.stringify({
            nombre: nombre.trim(),
            numeroMesa,
            fotoPerfilUrl: datosInvitado.fotoPerfilUrl || ''
          })
        );
      } else {
        localStorage.removeItem('datosRecordadosBoda');
      }

      alCompletarLogin(datosInvitado);
    } catch (error) {
      console.error('Error al conectarse con el servidor:', error);
      alert('Hubo un error al intentar ingresar. Revisá que el servidor esté corriendo.');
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
            <img src={fotoUrl} alt="Tu selfie" className={styles.fotoPreview} />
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