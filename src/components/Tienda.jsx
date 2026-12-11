import { useEffect, useMemo, useState } from 'react';
import './Tienda.css';
import { obtenerEstadoTienda, crearOrden, iniciarCheckout } from '../datos/api';
import {
  OPCIONES_ENTREGA,
  construirEnlaceWhatsApp,
  guardarPreferenciasPedido,
  leerPreferenciasPedido,
} from '../datos/configTienda';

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
  buscarProducto,
  coloresDeVariante,
} from '../datos/catalogo';

/* Se reexportan para quien ya importaba PREVENTA/PRODUCTOS desde aquí. */
export { PREVENTA, PRODUCTOS };

/* ===== INTERRUPTOR DE PAGOS AUTOMÁTICOS =====
   false = primera versión comercial: el pedido se envía por WhatsApp y el
   checkout de Mercado Pago (modo prueba) queda BLOQUEADO al público.
   Todo el código del pago (orden + Checkout Pro + RetornoPago) sigue aquí;
   para reactivarlo más adelante basta volver a poner `true` y publicar.
   Además, el backend mantiene su propio candado (MP_MODE=test y
   QA_CHECKOUT_TOKEN), así que el servidor también rechaza el flujo de
   prueba aunque alguien forzara este valor. */
const PAGO_AUTOMATICO_HABILITADO = false;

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

  /* ===== Pedido por WhatsApp =====
     Color elegido por variante (clave = varianteId). Cada variante es una
     línea propia del carrito, así se pueden pedir dos talles del mismo
     producto y cada uno lleva su color. */
  const [colores, setColores] = useState({});

  /* Tipo de entrega: solo se recuerda el TIPO (local/recoger/nacional).
     Nombre, dirección y teléfono los escribe el cliente en el chat. */
  const [entrega, setEntrega] = useState(() => leerPreferenciasPedido().entrega);

  /* Al pulsar el enlace se muestra el aviso de "abrimos WhatsApp". Es solo
     informativo: el pedido no se marca como pagado ni se descuenta stock. */
  const [pedidoEnviado, setPedidoEnviado] = useState(false);

  /* Mensaje del pedido y enlace wa.me: se arman en el navegador (sin
     servidor). Al pulsar el enlace, nada se marca como pagado ni se
     descuenta stock: el pedido queda por confirmar. */
  const mensajePedido = useMemo(
    () =>
      construirEnlaceWhatsApp(
        carrito.map((item) => ({
          ...item,
          color: colores[item.varianteId] || (coloresDeVariante(
            buscarProducto(item.id),
            item.varianteId
          )[0] || undefined),
        })),
        { entrega }
      ),
    [carrito, colores, entrega]
  );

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

  /* Si el carrito vuelve a tener cosas, se olvida el aviso de enviado. */
  useEffect(() => {
    if (carrito.length > 0) setPedidoEnviado(false);
  }, [carrito.length]);

  const cambiarForm = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  /* Crea la orden (reserva stock) y redirige al Checkout Pro.
     Se conserva para reactivar los pagos automáticos más adelante
     (PAGO_AUTOMATICO_HABILITADO = true). */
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
        Merch hecho a mano en el barrio. Armá tu pedido y mandalo por WhatsApp 🛒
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
                  const producto = buscarProducto(item.id);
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

                      {/* Stepper: − | cantidad | + */}
                      <span
                        className="tienda-carrito-controles"
                        role="group"
                        aria-label={`Cantidad de ${item.nombre}`}
                      >
                        <button
                          type="button"
                          className="tienda-carrito-btn"
                          aria-label={
                            item.cantidad === 1
                              ? `Quitar ${item.nombre} del carrito`
                              : `Quitar una unidad de ${item.nombre}`
                          }
                          title={
                            item.cantidad === 1 ? 'Quitar del carrito' : 'Quitar una unidad'
                          }
                          onClick={() =>
                            cambiarCantidad(item, item.cantidad - 1, maximo)
                          }
                        >
                          <span aria-hidden="true">−</span>
                        </button>

                        <span className="tienda-carrito-cantidad" aria-live="polite">
                          {item.cantidad}
                        </span>

                        <button
                          type="button"
                          className="tienda-carrito-btn"
                          aria-label={`Agregar una unidad de ${item.nombre}`}
                          disabled={enTope}
                          title={enTope ? 'No hay más unidades disponibles' : 'Agregar una unidad'}
                          onClick={() =>
                            cambiarCantidad(item, item.cantidad + 1, maximo)
                          }
                        >
                          <span aria-hidden="true">+</span>
                        </button>
                      </span>

                      <button
                        type="button"
                        className="tienda-carrito-quitar"
                        aria-label={`Quitar ${item.nombre} del carrito`}
                        title="Quitar del carrito"
                        onClick={() => {
                          /* Quita la línea completa. Usa quitarDelCarrito si
                             el padre la pasó; si no, cae a cantidad 0 (mismo
                             resultado) para no romper el componente. */
                          if (typeof quitarDelCarrito === 'function') {
                            quitarDelCarrito(item);
                          } else {
                            cambiarCantidad(item, 0, maximo);
                          }
                        }}
                      >
                        ✕
                      </button>

                      <span className="tienda-carrito-precio">
                        {formatearPrecio(item.precio * item.cantidad)}
                      </span>

                      {/* Color de esta variante (solo si hay más de uno). */}
                      {(() => {
                        const disponibles = coloresDeVariante(
                          producto,
                          item.varianteId
                        );
                        if (disponibles.length < 2) return null;
                        return (
                          <div
                            className="tienda-carrito-colores"
                            role="group"
                            aria-label={`Color de ${item.nombre}`}
                          >
                            <span className="tienda-carrito-colores__rotulo">Color:</span>
                            {disponibles.map((color) => {
                              const elegido =
                                (colores[item.varianteId] || disponibles[0]) === color;
                              return (
                                <button
                                  key={color}
                                  type="button"
                                  className={
                                    elegido
                                      ? 'tienda-talle tienda-talle--activo'
                                      : 'tienda-talle'
                                  }
                                  aria-pressed={elegido}
                                  onClick={() =>
                                    setColores((prev) => ({
                                      ...prev,
                                      [item.varianteId]: color,
                                    }))
                                  }
                                >
                                  {color}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </li>
                  );
                })}
              </ul>
              <p className="tienda-carrito-total">
                Subtotal: <strong>{formatearPrecio(total)}</strong>
              </p>
              {/* Vaciar todo el carrito de una vez. */}
              <button
                type="button"
                className="tienda-carrito-vaciar"
                onClick={() => {
                  if (typeof vaciarCarrito === 'function') vaciarCarrito();
                  setPedidoEnviado(false);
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

              {/* ===== PEDIDO POR WHATSAPP =====
                  Primera vía de compra. Solo se envía el TIPO de entrega: el
                  nombre, la dirección y el teléfono se escriben en el chat. */}
              <div className="tienda-whats">
                <div
                  className="tienda-entrega"
                  role="group"
                  aria-label="Tipo de entrega"
                >
                  <span className="tienda-entrega__rotulo">Entrega:</span>
                  <div className="tienda-entrega__opciones">
                    {OPCIONES_ENTREGA.map((opcion) => {
                      const activa = entrega === opcion.id;
                      return (
                        <button
                          key={opcion.id}
                          type="button"
                          className={
                            activa ? 'tienda-talle tienda-talle--activo' : 'tienda-talle'
                          }
                          aria-pressed={activa}
                          onClick={() => {
                            setEntrega(opcion.id);
                            guardarPreferenciasPedido({ entrega: opcion.id });
                          }}
                        >
                          {opcion.etiqueta}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <a
                  className="tienda-whats-btn"
                  href={mensajePedido}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPedidoEnviado(true)}
                >
                  <span className="tienda-whats-btn__icono" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18">
                      <path
                        d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4.2V17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M7 9.2c1.6 2.6 3.6 4.2 6.4 4.8l1.5-1.5-2-1.3-1 .8c-.9-.4-1.7-1.2-2.1-2.1l.8-1-1.3-2z"
                        fill="#25d366"
                      />
                    </svg>
                  </span>
                  Comprar por WhatsApp
                </a>

                {pedidoEnviado && (
                  <p className="tienda-whats-enviado" role="status">
                    ✓ Abrimos WhatsApp con tu pedido. Envíalo desde el chat para
                    que la banda lo reciba.
                  </p>
                )}

                <p className="tienda-whats-nota">
                  Se abre WhatsApp con el pedido escrito. El pedido queda{' '}
                  <strong>sujeto a confirmación de disponibilidad, envío y pago</strong>.
                  No se cobra ni se descuenta stock en este paso.
                </p>
              </div>

              {/* ===== Fase 2: Mercado Pago (BLOQUEADO en esta versión) =====
                  Se conserva la integración completa. Se muestra solo el aviso
                  y se reactiva poniendo PAGO_AUTOMATICO_HABILITADO = true. */}
              {!PAGO_AUTOMATICO_HABILITADO && (
                <p className="tienda-pago-aviso">
                  🔒 El cobro automático en línea está desactivado por ahora.
                </p>
              )}
              {PAGO_AUTOMATICO_HABILITADO && (
                <>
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
                </>
              )}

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
