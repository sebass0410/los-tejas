import { useState } from 'react';
import './Registro.css';
import { CLAVE_SESION } from './Hamburguesa';

/* ============================================================
   Registro — panel de registro e inicio de sesión de usuarios.
   ------------------------------------------------------------
   Se abre desde el menú hamburguesa (opciones "Registrarse" e
   "Iniciar sesión"). Sin backend por ahora: los usuarios se
   guardan en localStorage (clave CLAVE_USUARIOS) y la sesión
   activa en CLAVE_SESION (la misma que usa el hamburguesa).
   Cuando haya servidor, se reemplaza guardar/validar por la
   llamada a la API: el resto del flujo queda igual.
   ============================================================ */

/* Clave de localStorage para la lista de usuarios.
   CLAVE_SESION (sesión activa) es compartida con Hamburguesa. */
export const CLAVE_USUARIOS = 'lostejas-usuarios';

/* Lee la lista de usuarios guardados (array de {nombre, correo, clave}). */
function leerUsuarios() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_USUARIOS)) || [];
  } catch (e) {
    return [];
  }
}

/* Guarda la lista completa de usuarios. */
function guardarUsuarios(lista) {
  try {
    localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(lista));
  } catch (e) {
    /* Sin localStorage: el registro solo dura esta sesión de página. */
  }
}

/* Nota: sin backend la clave queda en texto plano en el navegador.
   Es válido para una demo local; en producción, hashear en servidor. */

function Registro({ onClose, alIniciarSesion }) {
  /* Modo del panel: 'registro' (crear cuenta) o 'login' (entrar). */
  const [modo, setModo] = useState('registro');

  /* Campos del formulario. */
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [clave2, setClave2] = useState('');

  /* Mensaje de error / éxito para el usuario. */
  const [mensaje, setMensaje] = useState(null);

  const cambiarModo = (nuevo) => {
    setModo(nuevo);
    setMensaje(null);
    setClave('');
    setClave2('');
  };

  /* ===== REGISTRO: crea la cuenta si el correo no existe. ===== */
  const registrar = (e) => {
    e.preventDefault();
    setMensaje(null);

    if (clave.length < 4) {
      setMensaje({ tipo: 'error', texto: 'La clave debe tener al menos 4 caracteres.' });
      return;
    }
    if (clave !== clave2) {
      setMensaje({ tipo: 'error', texto: 'Las claves no coinciden.' });
      return;
    }

    const usuarios = leerUsuarios();
    const existe = usuarios.some(
      (u) => u.correo.toLowerCase() === correo.trim().toLowerCase()
    );
    if (existe) {
      setMensaje({ tipo: 'error', texto: 'Ese correo ya está registrado. Iniciá sesión.' });
      return;
    }

    usuarios.push({ nombre: nombre.trim(), correo: correo.trim(), clave });
    guardarUsuarios(usuarios);

    /* Recién registrado: dejamos la sesión iniciada de una vez. */
    try {
      localStorage.setItem(CLAVE_SESION, 'si');
    } catch (err) {
      /* Sin localStorage seguimos igual. */
    }
    setMensaje({ tipo: 'ok', texto: `¡Bienvenido a la banda, ${nombre.trim()}! Cuenta creada.` });
    if (alIniciarSesion) alIniciarSesion(nombre.trim());
  };

  /* ===== LOGIN: valida contra los usuarios guardados. ===== */
  const entrar = (e) => {
    e.preventDefault();
    setMensaje(null);

    const usuarios = leerUsuarios();
    const usuario = usuarios.find(
      (u) => u.correo.toLowerCase() === correo.trim().toLowerCase() && u.clave === clave
    );

    if (!usuario) {
      setMensaje({ tipo: 'error', texto: 'Correo o clave incorrectos.' });
      return;
    }

    try {
      localStorage.setItem(CLAVE_SESION, 'si');
    } catch (err) {
      /* Sin localStorage seguimos igual. */
    }
    setMensaje({ tipo: 'ok', texto: `¡De vuelta por acá, ${usuario.nombre}!` });
    if (alIniciarSesion) alIniciarSesion(usuario.nombre);
  };

  return (
    <section
      id="registro"
      className="registro-panel"
      aria-labelledby="registro-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título y botón volver */}
      <div className="registro-cabecera">
        <h2 id="registro-titulo" className="registro-titulo">
          {modo === 'registro' ? 'Registrarse' : 'Iniciar sesión'}
        </h2>
        <button type="button" className="registro-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="registro-sub">
        {modo === 'registro'
          ? 'Creá tu cuenta para comprar merch y participar del foro.'
          : 'Entrá con tu correo y clave para completar tus compras.'}
      </p>

      {/* ===== Formulario de REGISTRO ===== */}
      {modo === 'registro' && (
        <form className="registro-form" onSubmit={registrar}>
          <input
            type="text"
            className="registro-input"
            placeholder="Tu nombre o apodo"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={30}
            required
          />
          <input
            type="email"
            className="registro-input"
            placeholder="Correo electrónico"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
          />
          <input
            type="password"
            className="registro-input"
            placeholder="Clave (mínimo 4 caracteres)"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            minLength={4}
            required
          />
          <input
            type="password"
            className="registro-input"
            placeholder="Repetí la clave"
            value={clave2}
            onChange={(e) => setClave2(e.target.value)}
            minLength={4}
            required
          />
          <button type="submit" className="registro-enviar">
            Crear cuenta
          </button>
        </form>
      )}

      {/* ===== Formulario de LOGIN ===== */}
      {modo === 'login' && (
        <form className="registro-form" onSubmit={entrar}>
          <input
            type="email"
            className="registro-input"
            placeholder="Correo electrónico"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
          />
          <input
            type="password"
            className="registro-input"
            placeholder="Clave"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            required
          />
          <button type="submit" className="registro-enviar">
            Entrar
          </button>
        </form>
      )}

      {/* Mensaje de error o éxito */}
      {mensaje && (
        <p
          className={
            mensaje.tipo === 'ok' ? 'registro-mensaje registro-mensaje--ok' : 'registro-mensaje'
          }
          role="status"
        >
          {mensaje.texto}
        </p>
      )}

      {/* Cambio de modo: registro <-> login */}
      <p className="registro-cambio">
        {modo === 'registro' ? (
          <>
            ¿Ya tenés cuenta?{' '}
            <button type="button" className="registro-link" onClick={() => cambiarModo('login')}>
              Iniciá sesión
            </button>
          </>
        ) : (
          <>
            ¿No tenés cuenta?{' '}
            <button
              type="button"
              className="registro-link"
              onClick={() => cambiarModo('registro')}
            >
              Registrate
            </button>
          </>
        )}
      </p>
    </section>
  );
}

export default Registro;
