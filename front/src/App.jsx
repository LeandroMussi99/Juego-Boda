import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { Sparkles, LogOut, User } from 'lucide-react';
import Login from './pages/Login';
import Ranking from './pages/Ranking';
import AdminPanel from './pages/AdminPanel';
import ListaMisiones from './components/ListaMisiones';
import MenuNavegacion from './components/MenuNavegacion';
import PantallaGigante from './pages/PantallaGigante';
import Muro from './pages/Muro';
import { apiFetch, storage, optimizarUrlCloudinary } from './services/api';
import './App.css';

function App() {
  const [invitado, setInvitado] = useState(() => storage.get('invitadoBoda'));

  const navigate = useNavigate();
  const location = useLocation();

  const manejarLogin = (datos) => {
    setInvitado(datos);
    storage.set('invitadoBoda', datos);
  };

  const cerrarSesion = () => {
    storage.remove('invitadoBoda');
    setInvitado(null);
    navigate('/');
  };

  const sumarPuntos = (puntosGanados) => {
    setInvitado((prev) => {
      if (!prev) return prev;
      const actualizado = { ...prev, puntosTotales: prev.puntosTotales + puntosGanados };
      storage.set('invitadoBoda', actualizado);
      return actualizado;
    });
  };

  useEffect(() => {
  if (!invitado?.id) return;

  apiFetch(`/api/invitados/${invitado.id}`)
    .then((datosFrescos) => {
      setInvitado((prev) => {
        const actualizado = { ...datosFrescos, token: prev?.token };
        storage.set('invitadoBoda', actualizado);
        return actualizado;
      });
    })
    .catch((err) => {
      console.error('Error al sincronizar perfil:', err);
      if (err.status === 404 || err.status === 401) {
        cerrarSesion();
      }
    });
  }, [invitado?.id, location.pathname]);

  if (location.pathname === '/pantalla') {
  return <PantallaGigante />;
  }

  if (!invitado) {
    return <Login alCompletarLogin={manejarLogin} />;
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="perfil-info">
          {invitado.fotoPerfilUrl ? (
            <img
              src={optimizarUrlCloudinary(invitado.fotoPerfilUrl, { ancho: 120 })}
              alt="Perfil"
              className="avatar-header"
            />
          ) : (
            <span className="avatar-placeholder">
              <User size={22} strokeWidth={1.75} />
            </span>
          )}
          <div>
            <h3 className="nombre-header">{invitado.nombre}</h3>
            <p className="puntos-header">
              <Sparkles size={14} strokeWidth={2} /> {invitado.puntosTotales} Puntos
            </p>
          </div>
        </div>

        <button onClick={cerrarSesion} className="btn-salir">
          <LogOut size={14} strokeWidth={2} /> Salir
        </button>
      </header>

      <Routes>
        <Route path="/" element={<ListaMisiones invitadoId={invitado.id} onMisionCompletada={sumarPuntos} />} />
        <Route path="/muro" element={<Muro />} />
        <Route path="/ranking" element={<Ranking invitadoId={invitado.id} />} />
        {invitado.esAdmin && <Route path="/admin" element={<AdminPanel adminActual={invitado} />} />}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

      <MenuNavegacion esAdmin={invitado.esAdmin} />
    </div>
  );
}

export default App;