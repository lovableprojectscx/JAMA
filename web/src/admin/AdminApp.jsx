import { useEffect, useState } from 'react';
import { obtenerSesionAdmin, guardarSesionAdmin, borrarSesionAdmin } from './sesion.js';
import { EVENTO_SESION_EXPIRADA } from '../compartido/jwt.js';
import AdminLogin from './AdminLogin.jsx';
import AdminPanel from './AdminPanel.jsx';

export default function AdminApp() {
  const [sesion, setSesion] = useState(() => obtenerSesionAdmin());
  const [avisoSesion, setAvisoSesion] = useState(null);

  useEffect(() => {
    function onExpirada(evento) {
      if (evento.detail?.ambito !== 'admin') return;
      borrarSesionAdmin();
      setSesion(null);
      setAvisoSesion('Tu sesión venció por seguridad. Vuelve a iniciar sesión para continuar.');
    }
    window.addEventListener(EVENTO_SESION_EXPIRADA, onExpirada);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, onExpirada);
  }, []);

  function handleLogin({ token, admin }) {
    guardarSesionAdmin({ token, admin });
    setAvisoSesion(null);
    setSesion({ token, admin });
  }

  function handleLogout() {
    borrarSesionAdmin();
    setAvisoSesion(null);
    setSesion(null);
  }

  if (!sesion) {
    return <AdminLogin onLogin={handleLogin} aviso={avisoSesion} />;
  }

  return <AdminPanel token={sesion.token} admin={sesion.admin} onLogout={handleLogout} />;
}
