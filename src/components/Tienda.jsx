import { useEffect, useState } from 'react';
import './Tienda.css';
import { obtenerEstadoTienda, crearOrden, iniciarCheckout } from '../datos/api';

/* ============================================================
   Tienda — sección que se abre al pulsar la tarjeta "Tienda"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------
   Merch de la banda en tarjetas: remeras, parches, discos, etc.
   Cada producto tiene un botón "Agregar" que lo suma al carrito
   que vive en App (el mismo que muestra el badge del ícono 🛒
   de la barra superior). El botón del carrito también abre
   este panel.
   ============================================================ */

/* ===== CATÁLOGO =====
   Los productos, precios (COP) y stock por variante viven en
   src/datos/catalogo.js (espejo del catálogo canónico del servidor).
   Aquí solo se importan. Para cambiar precios, stock o talles, editar
   ese archivo y su gemelo api/_lib/catalogo.js. */
import {
  PREVENTA,
  PRODUCTOS,
  formatearPrecio,
  stockTotal,
  buscarVariante,
} from '../datos/catalogo';

/* Se reexportan para quien ya importaba PREVENTA/PRODUCTOS desde aquí. */
export { PREVENTA, PRODUCTOS };

function Tienda({
  onClose,
  carrito,
  agregarAlCarrito,
  cambiarCantidad,
  quitarDelCarrito,
  vaciarCarrito,
}) {
  /* Talle elegido por producto (solo para los que tienen talles).
     clave = id del producto, valor = talle elegido. Se preselecciona el
     primer talle CON stock; si todos están agotados se deja vacío (null)
     para que el botón muestre "Agotado" y no se venda algo inexistente. */
  const [talles, setTalles] = useState(() => {
    const inicial = {};
    PRODUCTOS.forEach((p) => {
      if (p.talles && p.talles.length) {
        const conStock = p.talles.find((t) =>
          p.variantes.some((v) => v.talle === t && v.stock > 0)
        );
        inicial[p.id] = conStock || null;
      }
    });
    return inicial;
  });

  /* Carrito abierto dentro del panel: lista de lo agregado + total */
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  /* ===== Fase 2: pago con Mercado Pago ===== */
  /* ¿El backend permite pagar ahora? Se consulta /api/estado al abrir.
     En modo prueba queda deshabilitado para visitantes públicos. */
  const [pagoDisponible, setPagoDisponible] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    direccion: '',
    ciudad: '',
    departamento: '',
  });

  useEffect(() => {
    let vivo = true;
    obtenerEstadoTienda().then((est) => {
      if (vivo) setPagoDisponible(Boolean(est?.pago_habilitado));
    });
    return () => {
      vivo = false;
    };
  }, []);

  const cambiarForm = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  /* Crea la orden (reserva stock) y redirige al Checkout Pro. */
  const confirmarYPagar = async (e) => {
    e.preventDefault();
    setErrorPago('');
    setEnviando(true);
    try {
      const creada = await crearOrden(form, carrito);
      const codigo = creada?.orden?.codigo;
      if (!codigo) throw new Error('No se pudo crear la orden.');
      const pago = await iniciarCheckout(codigo);
      if (!pago?.url_checkout) throw new Error('No se recibió la URL de pago.');
      /* Redirección al checkout de Mercado Pago. */
      window.location.href = pago.url_checkout;
    } catch (err) {
      setErrorPago(err.message || 'No se pudo iniciar el pago. Intenta de nuevo.');
      setEnviando(false);
    }
  };

  const elegirTalle = (id, talle) => {
    setTalles((prev) => ({ ...prev, [id]: talle }));
  };

  const unidades = carrito.reduce((total, item) => total + item.cantidad, 0);
  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  return (
    <section
      id="tienda"
      className="tienda-panel"
      aria-labelledby="tienda-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título punk y botón para volver a la home */}
      <div className="tienda-cabecera">
        <h2 id="tienda-titulo" className="tienda-titulo">
          Tienda
        </h2>
        <button type="button" className="tienda-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="tienda-sub">
        Merch hecho a mano en el barrio. Tocá “Agregar” y lo mandamos directo al carrito 🛒
      </p>

      {/* Aviso general de preventa: se ve al abrir el panel */}
      {PREVENTA && (
        <p className="tienda-preventa-aviso">
          🔥 Todo el merch está en PREVENTA: reservá el tuyo y te avisamos en cuanto esté listo
          para entregar. El pago se coordina al confirmar la reserva.
        </p>
      )}

      {/* Barrita del carrito dentro del panel: cuántas unidades + ver detalle */}
      <div className="tienda-carrito-barra">
        <span>
          🛒 {unidades} {unidades === 1 ? 'artículo' : 'artículos'} · {formatearPrecio(total)}
        </span>
        <button
          type="button"
          className="tienda-carrito-toggle"
          onClick={() => setCarritoAbierto((v) => !v)}
          aria-expanded={carritoAbierto}
        >
          {carritoAbierto ? 'Ocultar' : 'Ver carrito'}
        </button>
      </div>

      {/* Detalle del carrito (solo si hay algo y está abierto) */}
      {carritoAbierto && (
        <div className="tienda-carrito" aria-label="Contenido del carrito">
          {carrito.length === 0 ? (
            <p className="tienda-carrito-vacio">
              El carrito está vacío. Agregá algo de merch 🤘
            </p>
          ) : (
            <>
              <ul className="tienda-carrito-lista">
                {carrito.map((item) => {
                  /* Stock disponible de la variante (para limitar el +).
                     En preventa se permite lo que haya en inventario. */
                  const producto = PRODUCTOS.find((p) => p.id === item.id);
                  const variante = producto
                    ? buscarVariante(producto, item.varianteId)
                    : null;
                  const maximo = variante ? variante.stock : undefined;
                  const enTope = maximo !== undefined && item.cantidad >= maximo;

                  return (
                    <li
                      key={item.varianteId || `${item.id}-${item.talle || 'u'}`}
                      className="tienda-carrito-item"
                    >
                      <span className="tienda-carrito-nombre">
                        {item.nombre}
                        {item.talle ? ` (talle ${item.talle})` : ''}
                      </span>

                      {/* Controles: menos | cantidad | más | quitar */}
                      <span
                        className="tienda-carrito-controles"
                        role="group"
                        aria-label={`Cantidad de ${item.nombre}`}
                      >
                        <button
                          type="button"
                          className="tienda-carrito-btn"
                          aria-label={`Quitar una unidad de ${item.nombre}`}
                          onClick={() =>
                            cambiarCantidad(item, item.cantidad - 1, maximo)
                          }
                        >
                          −
                        </button>

                        <span className="tienda-carrito-cantidad" aria-live="polite">
                          {item.cantidad}
                        </span>

                        <button
                          type="button"
                          className="tienda-carrito-btn"
                          aria-label={`Agregar una unidad de ${item.nombre}`}
                          disabled={enTope}
                          title={enTope ? 'No hay más unidades disponibles' : undefined}
                          onClick={() =>
                            cambiarCantidad(item, item.cantidad + 1, maximo)
                          }
                        >
                          +
                        </button>

                        <button
                          type="button"
                          className="tienda-carrito-quitar"
                          aria-label={`Quitar ${item.nombre} del carrito`}
                          title="Quitar del carrito"
                          onClick={() => quitarDelCarrito(item)}
                        >
                          🗑
                        </button>
                      </span>

                      <span className="tienda-carrito-precio">
                        {formatearPrecio(item.precio * item.cantidad)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="tienda-carrito-total">
                Total: <strong>{formatearPrecio(total)}</strong>
              </p>
              {/* Vaciar todo el carrito de una vez. */}
              <button
                type="button"
                className="tienda-carrito-vaciar"
                onClick={() => {
                  if (typeof vaciarCarrito === 'function') vaciarCarrito();
                  setMostrarFormulario(false);
                  setErrorPago('');
                }}
              >
                🗑 Vaciar carrito
              </button>
              {carrito.some((item) => item.preventa) && (
                <p className="tienda-carrito-preventa">
                  ⚠ Pedido de preventa: se paga al confirmar la entrega.
                </p>
              )}

              {/* Fase 2: botón que abre el formulario de datos y luego
                  lleva al Checkout Pro de Mercado Pago (modo prueba). */}
              {!pagoDisponible && (
                <p className="tienda-pago-aviso">
                  ⚠ El cobro en línea todavía no está habilitado para el público.
                </p>
              )}
              <button
                type="button"
                className="tienda-comprar"
                disabled={!pagoDisponible || enviando}
                onClick={() => setMostrarFormulario(true)}
              >
                {carrito.some((item) => item.preventa)
                  ? 'Confirmar reserva'
                  : 'Finalizar compra'}
              </button>

              {/* Formulario de comprador: obligatorio para crear la orden y
                  continuar al pago. Se muestra dentro del mismo panel. */}
              {mostrarFormulario && (
                <form className="tienda-form" onSubmit={confirmarYPagar}>
                  <p className="tienda-form-titulo">Datos para la reserva</p>
                  <input
                    className="tienda-input"
                    name="nombre"
                    placeholder="Nombre y apellido"
                    value={form.nombre}
                    onChange={cambiarForm}
                    maxLength={120}
                    required
                  />
                  <input
                    className="tienda-input"
                    name="correo"
                    type="email"
                    placeholder="Correo (te enviamos el comprobante)"
                    value={form.correo}
                    onChange={cambiarForm}
                    required
                  />
                  <input
                    className="tienda-input"
                    name="telefono"
                    placeholder="Teléfono / WhatsApp"
                    value={form.telefono}
                    onChange={cambiarForm}
                    maxLength={20}
                  />
                  <input
                    className="tienda-input"
                    name="direccion"
                    placeholder="Dirección de entrega"
                    value={form.direccion}
                    onChange={cambiarForm}
                    maxLength={240}
                  />
                  <div className="tienda-form-fila">
                    <input
                      className="tienda-input"
                      name="ciudad"
                      placeholder="Ciudad"
                      value={form.ciudad}
                      onChange={cambiarForm}
                      maxLength={100}
                    />
                    <input
                      className="tienda-input"
                      name="departamento"
                      placeholder="Departamento"
                      value={form.departamento}
                      onChange={cambiarForm}
                      maxLength={100}
                    />
                  </div>

                  {errorPago && <p className="tienda-error">{errorPago}</p>}

                  <div className="tienda-form-botones">
                    <button
                      type="submit"
                      className="tienda-publicar"
                      disabled={enviando}
                    >
                      {enviando ? 'Redirigiendo…' : `Pagar ${formatearPrecio(total)}`}
                    </button>
                    <button
                      type="button"
                      className="tienda-cancelar"
                      disabled={enviando}
                      onClick={() => setMostrarFormulario(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                  <p className="tienda-form-nota">
                    Te llevamos a Mercado Pago para pagar de forma segura.
                  </p>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* Grilla de productos */}
      <div className="tienda-grilla">
        {PRODUCTOS.map(({ id, nombre, precio, imagen, talles: tallesProducto, variantes, preventa }) => {
          /* En preventa se puede reservar aunque el stock sea 0: justamente
             se produce después. Solo se bloquea cuando se agotó la venta normal. */
          const enPreventa = Boolean(PREVENTA || preventa);
          /* En venta normal, un producto sin stock no se puede pedir. En
             preventa solo se bloquea SI YA SE AGOTÓ LA PREVENTA (stock 0),
             para no vender unidades que no existen en el inventario. */
          const agotado = stockTotal({ variantes }) === 0 && !enPreventa;
          /* Disponibilidad del talle elegido (el carrito descuenta por variante). */
          const talleElegido = tallesProducto && tallesProducto.length ? talles[id] : null;
          const varianteElegida = talleElegido
            ? buscarVariante({ variantes }, `${id}-${talleElegido}`)
            : variantes.find((v) => !v.talle);
          /* Exige talle elegido y con stock disponible (el mismo criterio que
             usa el servidor al reservar). Evita que el botón venda un talle
             agotado: el backend lo rechazaría con 409. */
          const sinTalleDisponible = Boolean(
            !varianteElegida || !(varianteElegida.stock > 0)
          );
          return (
            <article key={id} className={agotado ? 'tienda-card tienda-card--agotado' : 'tienda-card'}>
              <img className="tienda-card-img" src={imagen} alt={nombre} loading="lazy" />

              {/* Sello de preventa: cinta roja en la esquina de la tarjeta */}
              {enPreventa && <span className="tienda-preventa">Preventa</span>}

              <h3 className="tienda-card-nombre">{nombre}</h3>

              {/* Selector de talle (solo productos con talles) */}
              {tallesProducto && tallesProducto.length > 0 && (
                <div className="tienda-talles" role="group" aria-label={`Talle de ${nombre}`}>
                  {tallesProducto.map((t) => {
                    const v = buscarVariante({ variantes }, `${id}-${t}`);
                    /* En preventa el talle se marca agotado solo si no queda
                       inventario (ya se vendió la preventa de ese talle). */
                    const sinStock = !(v?.stock > 0);
                    return (
                      <button
                        key={t}
                        type="button"
                        className={[
                          'tienda-talle',
                          talles[id] === t ? 'tienda-talle--activo' : '',
                          sinStock ? 'tienda-talle--agotado' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => elegirTalle(id, t)}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="tienda-card-precio">{formatearPrecio(precio)}</p>

              <button
                type="button"
                className={enPreventa ? 'tienda-agregar tienda-agregar--preventa' : 'tienda-agregar'}
                disabled={agotado || sinTalleDisponible}
                onClick={() =>
                  agregarAlCarrito({
                    id,
                    nombre,
                    precio,
                    varianteId: `${id}-${talleElegido || 'u'}`,
                    talle: talleElegido || undefined,
                    preventa: enPreventa,
                  })
                }
              >
                {agotado || sinTalleDisponible
                  ? 'Agotado'
                  : enPreventa
                  ? 'Reservar'
                  : 'Agregar al carrito'}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default Tienda;
