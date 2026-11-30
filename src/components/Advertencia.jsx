import './Advertencia.css';

/* ============================================================
   Advertencia — pantalla de prevención +18 antes de la página
   ------------------------------------------------------------
   Se muestra SIEMPRE primero, tapando toda la página, porque
   el contenido del sitio (música, videos, tienda) incluye
   temas adultos: alcohol, drogas, violencia y lenguaje soez.

   Edad legal: 18 años (edad de mayoría de edad en Colombia,
   según el Código Civil colombiano, Ley 57 de 1887, art. 7).

   - "Soy mayor de 18 años" → entra a la página y la decisión
     se recuerda en localStorage (no vuelve a molestar).
   - "Soy menor de 18 años" → mensaje de salida y ningún acceso.
   ============================================================ */

const CLAVE_MEMORIA = 'tejas-advertencia-aceptada';

function Advertencia({ alEntrar }) {
  const rechazar = () => {
    // Se avisa al visitante menor de edad y NO se entra a la página.
    window.location.href = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  };

  const aceptar = () => {
    try {
      localStorage.setItem(CLAVE_MEMORIA, 'si');
    } catch (e) {
      /* Si el navegador bloquea localStorage, igual se entra. */
    }
    alEntrar();
  };

  return (
    <div className="advertencia" role="dialog" aria-modal="true" aria-labelledby="advertencia-titulo">
      <div className="advertencia__caja">
        {/* Sello de edad: círculo rojo con el 18 bien grande. */}
        <div className="advertencia__sello" aria-hidden="true">18+</div>

        <h1 id="advertencia-titulo" className="advertencia__titulo">
          Contenido para adultos
        </h1>

        <p className="advertencia__texto advertencia__texto--intro">
          Este sitio pertenece a la banda punk <strong>LOS TEJAS PUNK</strong> y
          contiene material dirigido solo a mayores de edad.
        </p>

        <ul className="advertencia__lista">
          <li className="advertencia__item">Consumo de alcohol y sustancias</li>
          <li className="advertencia__item">Violencia y agresividad en letras e imágenes</li>
          <li className="advertencia__item">Lenguaje soez y temáticas de exceso</li>
        </ul>

        <p className="advertencia__texto advertencia__texto--ley">
          La mayoría de edad en Colombia es de 18 años. Si eres menor, no puedes
          entrar a este sitio.
        </p>

        <div className="advertencia__botones">
          <button
            type="button"
            className="advertencia__boton advertencia__boton--entrar"
            onClick={aceptar}
          >
            ✔ Soy mayor de 18 años — Entrar
          </button>
          <button
            type="button"
            className="advertencia__boton advertencia__boton--salir"
            onClick={rechazar}
          >
            ✘ Soy menor de 18 años — Salir
          </button>
        </div>

        <p className="advertencia__pie">
          Al entrar aceptas que estás viendo este contenido por tu propia decisión.
        </p>
      </div>
    </div>
  );
}

export default Advertencia;
export { CLAVE_MEMORIA };
