import { useState } from 'react';
import { Eye, EyeOff, MessageCircle } from 'lucide-react';
import { iniciarSesion } from '../api.js';
import logoJama from '../../assets/jama-logo.png';
import { ENLACES_JAMA } from '../../compartido/enlaces-jama.js';

export default function LoginPantalla({ onIngresar, aviso = null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);

  async function handleSubmit(evento) {
    evento.preventDefault();
    setCargando(true);
    setErrorInfo(null);
    try {
      const { token, negocio } = await iniciarSesion(email.trim(), password);
      onIngresar({ token, negocio });
    } catch (err) {
      if (err.status === 401) {
        setErrorInfo({ mensaje: 'Correo o contraseña incorrectos.' });
      } else if (err.status === 403 && err.codigo) {
        // RF20: cuenta en revisión, rechazada (con motivo) o suspendida.
        let texto = err.message;
        if (err.codigo === 'NEGOCIO_PENDIENTE') {
          texto = 'Tu solicitud está en revisión. Te escribiremos por WhatsApp apenas sea aprobada para que puedas empezar a publicar.';
        } else if (err.motivo) {
          texto = `${err.message} Motivo: ${err.motivo}`;
        }
        setErrorInfo({ mensaje: texto, codigo: err.codigo });
      } else {
        setErrorInfo({ mensaje: 'No pudimos conectar. Revisa tu internet e intenta de nuevo.' });
      }
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="panel-login">
      <a href="/" className="panel-login__marca" aria-label="JAMA, inicio">
        <img src={logoJama} alt="JAMA" width="110" height="52" className="panel-login__logo" />
      </a>
      <h1 className="panel-login__titulo">Panel JAMA</h1>
      <p className="panel-login__subtitulo">Ingresa con el correo registrado en tu solicitud</p>

      <form className="panel-login__formulario" onSubmit={handleSubmit}>
        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Correo de tu negocio</span>
          <input
            className="panel-campo__input"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="ejemplo@tunegocio.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Contraseña</span>
          <div className="panel-campo__clave-wrap">
            <input
              className="panel-campo__input panel-campo__input--con-icono"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="panel-campo__toggle-clave"
              onClick={() => setMostrarPassword((prev) => !prev)}
              aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {mostrarPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </label>

        <div className="panel-login__ayuda-clave">
          <a
            href={ENLACES_JAMA.whatsappRecuperarClave}
            target="_blank"
            rel="noopener noreferrer"
          >
            ¿Olvidaste tu contraseña? Recupérala por WhatsApp
          </a>
        </div>

        {aviso && !errorInfo && (
          <p className="panel-aviso panel-aviso--pendiente">{aviso}</p>
        )}

        {errorInfo && (
          <p className={`panel-aviso ${errorInfo.codigo === 'NEGOCIO_PENDIENTE' ? 'panel-aviso--pendiente' : 'panel-aviso--error'}`}>
            {errorInfo.mensaje}
          </p>
        )}

        <button type="submit" className="panel-boton panel-boton--primario" disabled={cargando}>
          {cargando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <div className="panel-login__pie">
        <a
          href={ENLACES_JAMA.whatsappNegocios}
          target="_blank"
          rel="noopener noreferrer"
          className="panel-login__soporte-wa"
        >
          <MessageCircle size={16} aria-hidden="true" />
          <span>¿Necesitas ayuda? Escríbenos por WhatsApp</span>
        </a>
        <p className="panel-login__enlace-registro">
          ¿Tu negocio aún no está en JAMA?{' '}
          <a href="/negocios/registro">Solicita tu cuenta aquí</a>
        </p>
        <p className="panel-login__enlace-volver">
          <a href="/negocios">← Volver a información para negocios</a>
        </p>
      </div>
    </div>
  );
}
