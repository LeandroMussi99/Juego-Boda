import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { Sparkles, LogOut, User } from 'lucide-react';
import Login from './pages/Login';
import Ranking from './pages/Ranking';
import AdminPanel from './pages/AdminPanel';
import ListaMisiones from './components/ListaMisiones';
import MenuNavegacion from './components/MenuNavegacion';
import './App.css';

function App() {
  const [invitado, setInvitado] = useState(() => {
    const invitadoGuardado = localStorage.getItem('invitadoBoda');
    return invitadoGuardado ? JSON.parse(invitadoGuardado) : null;
  });

  const navigate = useNavigate();
  const location = useLocation();

  const manejarLogin = (datos) => {
    setInvitado(datos);
    localStorage.setItem('invitadoBoda', JSON.stringify(datos));
  };

  const cerrarSesion = () => {
    localStorage.removeItem('invitadoBoda');
    setInvitado(null);
    navigate('/'); 
  };

  const sumarPuntos = (puntosGanados) => {
    const invitadoActualizado = { ...invitado, puntosTotales: invitado.puntosTotales + puntosGanados };
    setInvitado(invitadoActualizado);
    localStorage.setItem('invitadoBoda', JSON.stringify(invitadoActualizado));
  };

  useEffect(() => {
    if (!invitado?.id) return;

    fetch(`${import.meta.env.VITE_API_URL}/api/invitados/${invitado.id}`)
      .then((res) => {
        if (!res.ok) throw new Error('No se pudo sincronizar');
        return res.json();
      })
      .then((datosFrescos) => {
        setInvitado(datosFrescos);
        localStorage.setItem('invitadoBoda', JSON.stringify(datosFrescos));
      })
      .catch((err) => console.error('Error al sincronizar perfil:', err));
  }, [invitado?.id, location.pathname]);

  if (!invitado) {
    return <Login alCompletarLogin={manejarLogin} />;
  }

  return (
    <div className="app-container">
      
      <header className="app-header">
        <div className="perfil-info">
          {invitado.fotoPerfilUrl ? (
            <img src={invitado.fotoPerfilUrl} alt="Perfil" className="avatar-header" />
          ) : (
            <span className="avatar-placeholder"><User size={22} strokeWidth={1.75}/></span>
          )}
          <div>
            <h3 className="nombre-header">{invitado.nombre}</h3>
            <p className="puntos-header"><Sparkles size={14} strokeWidth={2}/> {invitado.puntosTotales} Puntos</p>
          </div>
        </div>
        
        <button onClick={cerrarSesion} className="btn-salir"><LogOut size={14} strokeWidth={2}/> Salir</button>
      </header>

      <Routes>
        <Route path="/" element={<ListaMisiones invitadoId={invitado.id} onMisionCompletada={sumarPuntos} />} />
        <Route path="/ranking" element={<Ranking />} />
        {invitado.esAdmin && <Route path="/admin" element={<AdminPanel adminActual={invitado} />} />}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      
      <MenuNavegacion esAdmin={invitado.esAdmin} />
      
    </div>
  );
}

export default App;