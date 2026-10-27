import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/CrudPage/CrudPage.jsx';
import {
  IconAlertTriangle,
  IconBox,
  IconCart,
  IconCheck,
  IconMinus,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUserCircle,
} from '../../components/icons/icons.jsx';
import {
  anularVenta,
  listarVentas,
  obtenerTurnoAbierto,
  obtenerVentaCompleta,
  registrarVenta,
} from '../../api/ventas.js';
import { obtenerNegocio } from '../../api/negocio.js';
import { imprimirTicket } from '../../utils/ticket.js';
import VentaExitosa from './VentaExitosa.jsx';
import { listarProductosParaVenta } from '../../api/productos.js';
import {
  buscarClientePorDocumento,
  crearCliente,
  listarClientes,
  obtenerClienteVarios,
} from '../../api/clientes.js';
import { consultarDni, consultarRuc } from '../../api/consultas.js';
import { DIRECCION_PREDETERMINADA } from '../../utils/clienteRapido.js';
import { listarMetodosPago, listarSeries, listarTiposComprobante } from '../../api/catalogos.js';
import { mensajeDeError } from '../../api/errores.js';
import { RUTAS } from '../../rutas.js';
import { CAJERO, DUENO, VENDEDOR } from '../../auth/permisos.js';
import { obtenerSesion } from '../../auth/sesion.js';
import { coincideBusqueda } from '../../utils/busqueda.js';
import './Ventas.css';

// Punto de venta (POS) conectado al backend (POST /api/ventas).
// - Productos: buscador en tiempo real por nombre o código (↑ ↓ Enter, F2).
// - Cliente: se valida por documento según el comprobante (Boleta → DNI,
//   Factura → RUC). Si no existe, se registra ahí mismo.
// - El backend toma el precio de la base de datos, descuenta el stock y
//   calcula el IGV: los precios de venta YA incluyen IGV (subtotal = total / 1.18).
// - Hace falta un turno de caja abierto para vender.

// Cliente genérico para boletas sin DNI. Debe existir en la base de datos
// (se registra una vez desde Clientes con este DNI).
const DOC_CLIENTE_VARIOS = '00000000';

// Regla de negocio: la boleta simple siempre es a "Cliente varios"; la
// boleta pide DNI y la factura RUC (el backend también lo valida).
const esBoletaSimple = (etiqueta) => /boleta[\s_-]*simple/i.test(etiqueta ?? '');
const MAX_RESULTADOS = 8;

function formatearSoles(valor) {
  return `S/ ${(Number(valor) || 0).toFixed(2)}`;
}

function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Botones de cobro rápido en efectivo: el monto exacto y los billetes que
// alcanzan a cubrir el total (ej. total 37.50 → Exacto, S/ 40, S/ 50, S/ 100).
function montosRapidos(total) {
  const exacto = Math.round(total * 100) / 100;
  const opciones = [exacto];
  [10, 20, 50, 100, 200].forEach((billete) => {
    const monto = Math.ceil(total / billete) * billete;
    if (monto > exacto && !opciones.includes(monto)) opciones.push(monto);
  });
  return opciones.slice(0, 4);
}

function nombreCliente(c) {
  return [c.nombres, c.apellidoPa, c.apellidoMa].filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Buscador de productos en tiempo real
// ---------------------------------------------------------------------------
function BuscadorProductos({ productos, cantidadEnCanasta, onAgregar, inputRef }) {
  const [texto, setTexto] = useState('');
  const [indice, setIndice] = useState(0);
  const [abierto, setAbierto] = useState(false);

  const resultados = useMemo(() => {
    const termino = normalizar(texto);
    if (!termino) return [];
    return productos
      .filter((p) => p.estado !== 'Deshabilitado')
      // Sin tildes, por palabras en cualquier orden y aceptando plurales
      .filter((p) => coincideBusqueda(`${p.nombre} ${p.idproducto}`, texto))
      .slice(0, MAX_RESULTADOS);
  }, [productos, texto]);

  function disponible(p) {
    return p.stock - cantidadEnCanasta(p.idproducto);
  }

  function elegir(producto) {
    if (!producto || disponible(producto) <= 0) return;
    onAgregar(producto);
    setTexto('');
    setIndice(0);
  }

  function manejarTecla(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndice((i) => Math.min(i + 1, resultados.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Código exacto (útil con lector de código de barras) o el resaltado
      const exacto = productos.find((p) => p.idproducto.toLowerCase() === texto.trim().toLowerCase());
      elegir(exacto ?? resultados[indice]);
    } else if (e.key === 'Escape') {
      setTexto('');
    }
  }

  const mostrarLista = abierto && texto.trim() !== '';

  return (
    <div className="pos-buscador">
      <div className="pos-buscador__caja">
      <div className="pos-buscador__campo">
        <IconSearch size={18} />
        <input
          ref={inputRef}
          type="text"
          value={texto}
          placeholder="Escribe el nombre o código del producto…"
          onChange={(e) => {
            setTexto(e.target.value);
            setIndice(0);
            setAbierto(true);
          }}
          onKeyDown={manejarTecla}
          onFocus={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          autoComplete="off"
        />
        <kbd>F2</kbd>
      </div>

      {mostrarLista && (
        <ul className="pos-buscador__lista">
          {resultados.length === 0 ? (
            <li className="pos-buscador__vacio">Sin coincidencias para “{texto.trim()}”</li>
          ) : (
            resultados.map((p, i) => {
              const quedan = disponible(p);
              const agotado = quedan <= 0;
              const claseStock = agotado
                ? 'pos-stock pos-stock--agotado'
                : p.necesitaReposicion
                  ? 'pos-stock pos-stock--bajo'
                  : 'pos-stock';
              return (
                <li key={p.idproducto}>
                  <button
                    type="button"
                    className={`pos-buscador__item ${i === indice ? 'pos-buscador__item--activo' : ''}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setIndice(i)}
                    onClick={() => elegir(p)}
                    disabled={agotado}
                  >
                    <span className="pos-buscador__icono">
                      <IconBox size={18} />
                    </span>
                    <span className="pos-buscador__info">
                      <strong>{p.nombre}</strong>
                      <small>
                        {p.idproducto} · {p.categoria}
                      </small>
                    </span>
                    <span className="pos-buscador__precio">
                      {formatearSoles(p.precioVenta)}
                      <small className={claseStock}>{agotado ? 'Sin stock' : `Stock: ${quedan}`}</small>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
      </div>
      <p className="pos-ayuda">↑ ↓ para moverte · Enter para agregar · Esc para limpiar</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Registro rápido de cliente (cuando el documento no está en la base de datos)
// Los nombres se traen de RENIEC (DNI) o SUNAT (RUC); solo se pide el celular.
// Correo y dirección son opcionales. Si la consulta falla, se escriben a mano.
// ---------------------------------------------------------------------------
function RegistroRapido({ documento, onRegistrado, onCancelar }) {
  const esEmpresa = documento.length === 11;
  const [consulta, setConsulta] = useState('cargando'); // cargando | ok | manual
  const [avisoConsulta, setAvisoConsulta] = useState('');
  const [infoSunat, setInfoSunat] = useState(null);
  const [datos, setDatos] = useState({
    nombres: '',
    apellidoPa: '',
    apellidoMa: '',
    correo: '',
    // Predeterminados: con un solo clic se registra. Se pueden reemplazar.
    celular: '',
    direccion: DIRECCION_PREDETERMINADA,
  });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const celularRef = useRef(null);
  const registrarRef = useRef(null);

  useEffect(() => {
    // DNI 00000000 = "Cliente varios": no es un DNI real, así que NO se
    // consulta RENIEC (no se gasta una consulta). Se llena con un nombre fijo.
    if (documento === DOC_CLIENTE_VARIOS) {
      setDatos((d) => ({ ...d, nombres: 'CLIENTE', apellidoPa: 'VARIOS', apellidoMa: 'GENERAL' }));
      setConsulta('ok');
      setTimeout(() => registrarRef.current?.focus(), 0);
      return undefined;
    }

    let vigente = true;
    setConsulta('cargando');
    const peticion = esEmpresa ? consultarRuc(documento) : consultarDni(documento);
    peticion
      .then((r) => {
        if (!vigente) return;
        if (esEmpresa) {
          setDatos((d) => ({
            ...d,
            nombres: (r.razonSocial ?? '').slice(0, 85),
            direccion: (r.direccion || DIRECCION_PREDETERMINADA).slice(0, 200),
          }));
          setInfoSunat({ estado: r.estado, condicion: r.condicion });
        } else {
          setDatos((d) => ({
            ...d,
            nombres: (r.nombres ?? '').slice(0, 45),
            apellidoPa: (r.apellidoPa ?? '').slice(0, 45),
            apellidoMa: (r.apellidoMa ?? '').slice(0, 45),
          }));
        }
        setConsulta('ok');
        // Foco en "Registrar y usar": Enter o un clic y queda registrado
        setTimeout(() => registrarRef.current?.focus(), 0);
      })
      .catch((err) => {
        if (!vigente) return;
        const sinDatos = err?.response?.status === 404;
        setAvisoConsulta(
          sinDatos
            ? `${esEmpresa ? 'SUNAT' : 'RENIEC'} no devolvió datos para ese ${esEmpresa ? 'RUC' : 'DNI'}. Revisa el número o escribe los datos a mano.`
            : `${mensajeDeError(err, 'No se pudo consultar el documento.')} Escribe los datos a mano.`
        );
        setConsulta('manual');
      });
    return () => {
      vigente = false;
    };
  }, [documento, esEmpresa]);

  function cambiar(campo, valor) {
    setDatos((d) => ({ ...d, [campo]: valor }));
  }

  function validar() {
    if (!datos.nombres.trim()) return esEmpresa ? 'La razón social es obligatoria.' : 'Los nombres son obligatorios.';
    if (!esEmpresa && (!datos.apellidoPa.trim() || !datos.apellidoMa.trim())) return 'Ingresa ambos apellidos.';
    if (datos.celular.trim() && !/^\d{9}$/.test(datos.celular.trim())) return 'El celular debe tener 9 dígitos.';
    if (datos.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) return 'El correo no es válido.';
    return null;
  }

  async function guardar(e) {
    e.preventDefault();
    const mensaje = validar();
    if (mensaje) {
      setError(mensaje);
      return;
    }
    setError('');
    setGuardando(true);
    try {
      // Una sola llamada: el backend crea la persona/empresa y el cliente (o
      // devuelve el que ya existía) y responde con el cliente listo para usar.
      const nuevo = await crearCliente({ ...datos, numeroDoc: documento });
      onRegistrado(nuevo);
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo registrar el cliente.'));
    } finally {
      setGuardando(false);
    }
  }

  const nombreMostrado = esEmpresa
    ? datos.nombres
    : [datos.nombres, datos.apellidoPa, datos.apellidoMa].filter(Boolean).join(' ');
  const contribuyenteInactivo =
    infoSunat && ((infoSunat.estado && infoSunat.estado !== 'ACTIVO') || (infoSunat.condicion && infoSunat.condicion !== 'HABIDO'));

  return (
    <form className="pos-registro" onSubmit={guardar}>
      <div className="pos-registro__titulo">
        <span>Nuevo cliente</span>
        <small>
          {esEmpresa ? 'RUC' : 'DNI'} {documento}
        </small>
      </div>

      {consulta === 'cargando' && (
        <p className="pos-registro__consulta">Consultando {esEmpresa ? 'SUNAT' : 'RENIEC'}…</p>
      )}

      {consulta === 'ok' && (
        <div className="pos-registro__encontrado">
          <span className="pos-check">
            <IconCheck size={14} />
          </span>
          <div>
            <strong>{nombreMostrado}</strong>
            <small>
              {documento === DOC_CLIENTE_VARIOS ? 'Cliente genérico para ventas sin DNI' : `Datos de ${esEmpresa ? 'SUNAT' : 'RENIEC'}`}
              {infoSunat?.estado && ` · ${infoSunat.estado}`}
              {infoSunat?.condicion && ` · ${infoSunat.condicion}`}
            </small>
          </div>
          <button type="button" className="pos-enlace" onClick={() => setConsulta('manual')}>
            Editar
          </button>
        </div>
      )}
      {contribuyenteInactivo && (
        <p className="pos-cliente__aviso pos-cliente__aviso--info">
          Atención: este RUC no figura como ACTIVO / HABIDO en SUNAT.
        </p>
      )}

      {consulta === 'manual' && avisoConsulta && <p className="pos-cliente__aviso pos-cliente__aviso--info">{avisoConsulta}</p>}

      {consulta !== 'cargando' && (
        <div className="pos-registro__campos">
          {consulta === 'manual' && (
            <>
              <label className="crud__campo pos-registro__ancho">
                {esEmpresa ? 'Razón social' : 'Nombres'}
                <input
                  value={datos.nombres}
                  onChange={(e) => cambiar('nombres', e.target.value)}
                  maxLength={esEmpresa ? 85 : 45}
                  autoFocus
                />
              </label>
              {!esEmpresa && (
                <>
                  <label className="crud__campo">
                    Apellido paterno
                    <input value={datos.apellidoPa} onChange={(e) => cambiar('apellidoPa', e.target.value)} maxLength={45} />
                  </label>
                  <label className="crud__campo">
                    Apellido materno
                    <input value={datos.apellidoMa} onChange={(e) => cambiar('apellidoMa', e.target.value)} maxLength={45} />
                  </label>
                </>
              )}
            </>
          )}
          <label className="crud__campo">
            Celular <span className="pos-opcional">(opcional)</span>
            <input
              ref={celularRef}
              value={datos.celular}
              onChange={(e) => cambiar('celular', e.target.value.replace(/\D/g, ''))}
              onFocus={(e) => e.target.select()}
              maxLength={9}
              placeholder="987654321"
              inputMode="numeric"
            />
          </label>
          <label className="crud__campo">
            Correo <span className="pos-opcional">(opcional)</span>
            <input type="email" value={datos.correo} onChange={(e) => cambiar('correo', e.target.value)} maxLength={120} />
          </label>
          <label className="crud__campo pos-registro__ancho">
            Dirección <span className="pos-opcional">(opcional)</span>
            <input value={datos.direccion} onChange={(e) => cambiar('direccion', e.target.value)} maxLength={200} />
          </label>
        </div>
      )}

      {error && <p className="crud__error">{error}</p>}
      <div className="pos-registro__acciones">
        <button type="button" className="crud__btn crud__btn--cancelar" onClick={onCancelar}>
          Cancelar
        </button>
        <button
          ref={registrarRef}
          type="submit"
          className="crud__btn crud__btn--nuevo"
          disabled={guardando || consulta === 'cargando'}
        >
          {guardando ? 'Registrando…' : 'Registrar y usar'}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Selección / validación del cliente por documento
// ---------------------------------------------------------------------------
function SelectorCliente({ esFactura, soloClienteVarios, clientes, cliente, onSeleccionar, onRecargarClientes }) {
  const [documento, setDocumento] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [buscando, setBuscando] = useState(false);

  const largoEsperado = esFactura ? 11 : 8;
  const clienteVarios = clientes.find((c) => c.numeroDoc === DOC_CLIENTE_VARIOS);

  // Al cambiar de comprobante: la boleta simple pone "Cliente varios" sola;
  // en boleta o factura se quita el cliente si ya no corresponde (incluido
  // "Cliente varios", para no emitir por error una boleta sin DNI).
  useEffect(() => {
    setRegistrando(false);
    if (soloClienteVarios) {
      if (cliente?.numeroDoc !== DOC_CLIENTE_VARIOS) usarClienteVarios();
      return;
    }
    if (cliente && (cliente.numeroDoc === DOC_CLIENTE_VARIOS || cliente.numeroDoc.length !== largoEsperado)) {
      onSeleccionar(null);
      setDocumento('');
      setMensaje(esFactura ? 'Para factura se necesita un cliente con RUC.' : 'Para boleta se necesita un cliente con DNI.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esFactura, soloClienteVarios]);

  async function buscar(docForzado) {
    const doc = (typeof docForzado === 'string' ? docForzado : documento).trim();
    setRegistrando(false);
    if (!new RegExp(`^\\d{${largoEsperado}}$`).test(doc)) {
      setMensaje(esFactura ? 'Ingresa un RUC de 11 dígitos.' : 'Ingresa un DNI de 8 dígitos.');
      return;
    }
    if (doc === DOC_CLIENTE_VARIOS) {
      setMensaje('Para vender sin DNI elige Boleta simple.');
      return;
    }
    setMensaje('');

    // 1) En la lista ya cargada (instantáneo)
    const encontrado = clientes.find((c) => c.numeroDoc === doc);
    if (encontrado) {
      onSeleccionar(encontrado);
      return;
    }

    // 2) La lista puede estar desactualizada (cliente registrado hace un
    //    momento, en otra pestaña o desde Clientes): se confirma con el
    //    backend antes de tratarlo como cliente nuevo.
    setBuscando(true);
    try {
      const enServidor = await buscarClientePorDocumento(doc);
      if (enServidor) {
        onSeleccionar(enServidor);
        onRecargarClientes(); // refresca la lista para las próximas búsquedas
        return;
      }
      onSeleccionar(null);
      setRegistrando(true);
    } catch (err) {
      setMensaje(mensajeDeError(err, 'No se pudo buscar el cliente.'));
    } finally {
      setBuscando(false);
    }
  }

  function alRegistrar(nuevo) {
    onSeleccionar(nuevo);
    setRegistrando(false);
    onRecargarClientes(); // en segundo plano, para las próximas búsquedas
  }

  // "Cliente varios" (solo boleta simple) lo resuelve el backend: lo crea
  // si todavía no existe
  async function usarClienteVarios() {
    setMensaje('');
    if (clienteVarios) {
      onSeleccionar(clienteVarios);
      return;
    }
    setBuscando(true);
    try {
      onSeleccionar(await obtenerClienteVarios());
      onRecargarClientes();
    } catch (err) {
      setMensaje(mensajeDeError(err, 'No se pudo obtener el cliente varios.'));
    } finally {
      setBuscando(false);
    }
  }

  function cambiarCliente() {
    onSeleccionar(null);
    setDocumento('');
    setMensaje('');
  }

  if (cliente) {
    const esVarios = cliente.numeroDoc === DOC_CLIENTE_VARIOS;
    return (
      <div className="pos-cliente pos-cliente--ok">
        <span className="pos-check">
          <IconCheck size={16} />
        </span>
        <div className="pos-cliente__datos">
          <strong>{esVarios ? 'Cliente varios' : nombreCliente(cliente)}</strong>
          <small>
            {cliente.numeroDoc.length === 11 ? 'RUC' : 'DNI'} {cliente.numeroDoc}
            {!esVarios && cliente.celular ? ` · ${cliente.celular}` : ''}
          </small>
        </div>
        {soloClienteVarios ? (
          <small className="pos-cliente__nota">Boleta simple</small>
        ) : (
          <button type="button" className="pos-enlace" onClick={cambiarCliente}>
            Cambiar
          </button>
        )}
      </div>
    );
  }

  // Boleta simple mientras se obtiene "Cliente varios" (o si falló)
  if (soloClienteVarios) {
    return (
      <div className="pos-cliente">
        {mensaje ? (
          <>
            <p className="pos-cliente__aviso">{mensaje}</p>
            <button type="button" className="pos-enlace" onClick={usarClienteVarios} disabled={buscando}>
              Reintentar
            </button>
          </>
        ) : (
          <p className="pos-cliente__aviso pos-cliente__aviso--info">Cargando Cliente varios…</p>
        )}
      </div>
    );
  }

  return (
    <div className="pos-cliente">
      <div className="pos-cliente__busqueda">
        <input
          type="text"
          inputMode="numeric"
          value={documento}
          maxLength={largoEsperado}
          placeholder={esFactura ? 'RUC del cliente (11 dígitos)' : 'DNI del cliente (8 dígitos)'}
          onChange={(e) => {
            setDocumento(e.target.value.replace(/\D/g, ''));
            setMensaje('');
            setRegistrando(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              buscar();
            }
          }}
        />
        <button type="button" className="crud__btn crud__btn--nuevo" onClick={buscar} disabled={buscando}>
          <IconSearch size={16} />
          {buscando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>

      {mensaje && <p className="pos-cliente__aviso">{mensaje}</p>}

      {registrando && (
        <>
          <p className="pos-cliente__aviso pos-cliente__aviso--info">
            Cliente nuevo: revisa sus datos y regístralo.
          </p>
          <RegistroRapido
            documento={documento.trim()}
            onRegistrado={alRegistrar}
            onCancelar={() => setRegistrando(false)}
          />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------
function Ventas() {
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [metodos, setMetodos] = useState([]);
  const [comprobantes, setComprobantes] = useState([]);
  const [series, setSeries] = useState([]);
  const [turno, setTurno] = useState(null);
  const [turnoCargado, setTurnoCargado] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [anulando, setAnulando] = useState(null);
  // Anular (el backend valida lo mismo): dueño siempre; cajero con el turno
  // abierto; vendedor solo sus propias ventas de su turno abierto.
  const sesion = obtenerSesion();
  function puedeAnular(venta) {
    if (sesion?.codigoRol === DUENO || sesion?.codigoRol === CAJERO) return true;
    return (
      sesion?.codigoRol === VENDEDOR &&
      venta.idUsuario === sesion.idtercero &&
      turno != null &&
      venta.idTurnoCaja === turno.idTurnoCaja
    );
  }

  const [canasta, setCanasta] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [idComprobante, setIdComprobante] = useState('');
  const [idSerie, setIdSerie] = useState('');
  const [idMetodo, setIdMetodo] = useState('');
  const [montoRecibido, setMontoRecibido] = useState('');

  const [error, setError] = useState('');
  const [exito, setExito] = useState(null);
  // Cambia en cada venta nueva para reiniciar el buscador de cliente (y su DNI)
  const [claveCliente, setClaveCliente] = useState(0);
  const [imprimiendo, setImprimiendo] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const buscadorRef = useRef(null);

  function cargarProductos() {
    // Catálogo para vender: sin precio de compra
    return listarProductosParaVenta()
      .then(setProductos)
      .catch(() => setProductos([]));
  }

  async function cargarClientes() {
    try {
      const lista = await listarClientes();
      setClientes(lista);
      return lista;
    } catch {
      setClientes([]);
      return [];
    }
  }

  async function manejarAnular(venta) {
    const motivo = window.prompt(
      `Anular la venta ${venta.comprobante} por ${formatearSoles(venta.total)}.

El stock vuelve al inventario y deja de contar en la caja. Escribe el motivo:`
    );
    if (motivo === null) return;
    if (!motivo.trim()) {
      window.alert('El motivo de la anulación es obligatorio.');
      return;
    }
    setAnulando(venta.codigo);
    try {
      await anularVenta(venta.codigo, motivo);
      cargarHistorial();
      cargarProductos(); // el stock volvió
    } catch (e) {
      window.alert(mensajeDeError(e, 'No se pudo anular la venta.'));
    } finally {
      setAnulando(null);
    }
  }

  function cargarHistorial() {
    return listarVentas()
      .then(setHistorial)
      .catch(() => setHistorial([]))
      .finally(() => setCargandoHistorial(false));
  }

  useEffect(() => {
    cargarProductos();
    cargarClientes();
    cargarHistorial();
    listarMetodosPago()
      .then((lista) => {
        setMetodos(lista);
        const efectivo = lista.find((m) => /efectivo/i.test(m.label));
        setIdMetodo((efectivo ?? lista[0])?.value ?? '');
      })
      .catch(() => setMetodos([]));
    listarTiposComprobante()
      .then((lista) => {
        setComprobantes(lista);
        const boleta = lista.find((c) => /^boleta$/i.test(c.label.trim()));
        setIdComprobante((boleta ?? lista[0])?.value ?? '');
      })
      .catch(() => setComprobantes([]));
    listarSeries()
      .then(setSeries)
      .catch(() => setSeries([]));
    obtenerTurnoAbierto()
      .then(setTurno)
      .catch(() => setTurno(null))
      .finally(() => setTurnoCargado(true));
  }, []);

  // F2 = ir al buscador de productos
  useEffect(() => {
    function atajo(e) {
      if (e.key === 'F2') {
        e.preventDefault();
        buscadorRef.current?.focus();
      }
    }
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, []);

  const comprobanteSel = comprobantes.find((c) => c.value === idComprobante);
  const esFactura = /factura/i.test(comprobanteSel?.label ?? '');
  const soloClienteVarios = esBoletaSimple(comprobanteSel?.label);
  // Series del comprobante elegido (B001, F001...). Si hay una sola se usa sola.
  const seriesDelTipo = series.filter((s) => s.idTipoComprobante === idComprobante);
  const serieSel = seriesDelTipo.find((s) => s.value === idSerie) ?? seriesDelTipo[0];
  const metodoSel = metodos.find((m) => m.value === idMetodo);
  const esEfectivo = /efectivo/i.test(metodoSel?.label ?? '');

  const cantidadEnCanasta = (id) => canasta.find((i) => i.idProducto === id)?.cantidad ?? 0;
  const stockDe = (id) => productos.find((p) => p.idproducto === id)?.stock ?? 0;

  // Los precios ya incluyen IGV: el total es la suma y el subtotal se deduce
  const total = canasta.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const subtotal = total / 1.18;
  const igv = total - subtotal;
  const unidades = canasta.reduce((s, i) => s + i.cantidad, 0);

  // Con tarjeta / Yape / transferencia se cobra el monto exacto
  const recibido = esEfectivo ? Number(montoRecibido) || 0 : total;
  const vuelto = Math.max(recibido - total, 0);
  const faltaDinero = esEfectivo && canasta.length > 0 && montoRecibido !== '' && recibido + 0.0001 < total;

  const pendientes = [];
  if (!turno) pendientes.push('abrir un turno de caja');
  if (canasta.length === 0) pendientes.push('agregar productos');
  if (idComprobante && !serieSel) pendientes.push('registrar una serie para este comprobante');
  if (!cliente) pendientes.push(esFactura ? 'identificar al cliente con RUC' : 'identificar al cliente');
  if (esEfectivo && canasta.length > 0 && (montoRecibido === '' || faltaDinero)) {
    pendientes.push('ingresar el monto recibido');
  }
  const listoParaVender = pendientes.length === 0 && Boolean(idComprobante) && Boolean(idMetodo);

  function agregar(producto) {
    setExito(null);
    setCanasta((actual) => {
      const existente = actual.find((i) => i.idProducto === producto.idproducto);
      if (existente) {
        if (existente.cantidad >= producto.stock) return actual;
        return actual.map((i) => (i.idProducto === producto.idproducto ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [
        ...actual,
        { idProducto: producto.idproducto, nombre: producto.nombre, precio: producto.precioVenta, cantidad: 1 },
      ];
    });
  }

  function cambiarCantidad(idProducto, nueva) {
    const cantidad = Math.max(1, Math.min(Math.floor(Number(nueva)) || 1, stockDe(idProducto)));
    setCanasta((actual) => actual.map((i) => (i.idProducto === idProducto ? { ...i, cantidad } : i)));
  }

  function quitar(idProducto) {
    setCanasta((actual) => actual.filter((i) => i.idProducto !== idProducto));
  }

  function nuevaVenta() {
    setCanasta([]);
    setCliente(null);
    setMontoRecibido('');
    setError('');
    setClaveCliente((k) => k + 1); // limpia también el DNI escrito
  }

  // Ticket de 80 mm: se pide la venta completa al backend y los datos del negocio
  async function imprimirVenta(idVenta) {
    setImprimiendo(idVenta);
    try {
      const [venta, negocio] = await Promise.all([
        obtenerVentaCompleta(idVenta),
        obtenerNegocio().catch(() => null), // sin datos del negocio igual se imprime
      ]);
      imprimirTicket(venta, negocio);
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo preparar el ticket.'));
    } finally {
      setImprimiendo(null);
    }
  }

  // Después de una venta: la siguiente empieza limpia...
  function empezarNuevaVenta() {
    setExito(null);
    buscadorRef.current?.focus();
  }

  // ...o con el mismo cliente, para una segunda compra seguida
  function otraVentaMismoCliente() {
    if (exito?.clienteSeleccionado) setCliente(exito.clienteSeleccionado);
    setExito(null);
    buscadorRef.current?.focus();
  }

  async function procesar() {
    if (!listoParaVender || guardando) return;
    setError('');
    setGuardando(true);
    try {
      const resultado = await registrarVenta({
        idTurnoCaja: turno.idTurnoCaja,
        idCliente: cliente.id,
        idSerie: serieSel.value,
        idMetodoPago: idMetodo,
        montoRecibido: recibido.toFixed(2),
        carrito: canasta,
      });
      setExito({
        idVenta: resultado.idVenta,
        clienteSeleccionado: cliente,
        total: resultado.total || total,
        vuelto: resultado.vuelto,
        cliente: cliente.numeroDoc === DOC_CLIENTE_VARIOS ? 'Cliente varios' : nombreCliente(cliente),
        comprobante: resultado.comprobante || `${comprobanteSel?.label ?? ''} ${serieSel.label}`,
      });
      nuevaVenta();
      cargarHistorial();
      cargarProductos(); // el stock bajó
      buscadorRef.current?.focus();
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo registrar la venta. Revisa el stock y que el turno de caja siga abierto.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="crud pos">
      <PageHeader icon={IconCart} color="#ef4444" title="Ventas" subtitle="Punto de venta (POS)" />

      {turnoCargado && !turno && (
        <div className="pos-alerta">
          <IconAlertTriangle size={18} />
          <span>No hay un turno de caja abierto: no se pueden registrar ventas.</span>
          <Link to={RUTAS.turno}>Abrir caja</Link>
        </div>
      )}

      {/* Ventana flotante al terminar la venta: imprimir, nueva venta o mismo cliente */}
      {exito && (
        <VentaExitosa exito={exito} onNuevaVenta={empezarNuevaVenta} onMismoCliente={otraVentaMismoCliente} />
      )}

      <div className="pos-grid">
        {/* ---------------- Columna izquierda ---------------- */}
        <div className="pos-col">
          <section className="pos-card">
            <h2 className="pos-card__titulo">Datos de la transacción</h2>

            <div className="pos-campo">
              <span className="pos-campo__label">Tipo de comprobante</span>
              <div className="pos-segmento">
                {comprobantes.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className={`pos-segmento__op ${c.value === idComprobante ? 'pos-segmento__op--activa' : ''}`}
                    onClick={() => setIdComprobante(c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              {seriesDelTipo.length > 1 && (
                <div className="pos-segmento">
                  {seriesDelTipo.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      className={`pos-segmento__op ${s.value === serieSel?.value ? 'pos-segmento__op--activa' : ''}`}
                      onClick={() => setIdSerie(s.value)}
                    >
                      Serie {s.label}
                    </button>
                  ))}
                </div>
              )}
              {seriesDelTipo.length === 1 && <small>Serie {serieSel.label}</small>}
            </div>

            <div className="pos-campo">
              <span className="pos-campo__label">Método de pago</span>
              <div className="pos-segmento">
                {metodos.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    className={`pos-segmento__op ${m.value === idMetodo ? 'pos-segmento__op--activa' : ''}`}
                    onClick={() => setIdMetodo(m.value)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pos-campo">
              <span className="pos-campo__label">
                <IconUserCircle size={15} />
                Cliente {esFactura && <em>· RUC obligatorio para factura</em>}
                {soloClienteVarios && <em>· siempre Cliente varios</em>}
                {!esFactura && !soloClienteVarios && <em>· DNI obligatorio para boleta</em>}
              </span>
              <SelectorCliente
                key={claveCliente}
                esFactura={esFactura}
                soloClienteVarios={soloClienteVarios}
                clientes={clientes}
                cliente={cliente}
                onSeleccionar={setCliente}
                onRecargarClientes={cargarClientes}
              />
            </div>
          </section>

          <section className="pos-card">
            <h2 className="pos-card__titulo">
              Canasta de ítems
              {unidades > 0 && <span className="pos-pill">{unidades} unid.</span>}
            </h2>

            {canasta.length === 0 ? (
              <div className="pos-vacio">
                <IconCart size={28} />
                <p>La canasta está vacía. Busca un producto a la derecha (F2).</p>
              </div>
            ) : (
              <table className="pos-tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Cantidad</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {canasta.map((item) => (
                    <tr key={item.idProducto}>
                      <td className="pos-tabla__producto">
                        <strong>{item.nombre}</strong>
                        <small>{item.idProducto}</small>
                      </td>
                      <td>{formatearSoles(item.precio)}</td>
                      <td>
                        <div className="pos-cantidad">
                          <button
                            type="button"
                            onClick={() =>
                              item.cantidad > 1 ? cambiarCantidad(item.idProducto, item.cantidad - 1) : quitar(item.idProducto)
                            }
                            aria-label="Restar una unidad"
                          >
                            <IconMinus size={14} />
                          </button>
                          <input
                            type="number"
                            min="1"
                            max={stockDe(item.idProducto)}
                            value={item.cantidad}
                            onChange={(e) => cambiarCantidad(item.idProducto, e.target.value)}
                            aria-label="Cantidad"
                          />
                          <button
                            type="button"
                            onClick={() => cambiarCantidad(item.idProducto, item.cantidad + 1)}
                            disabled={item.cantidad >= stockDe(item.idProducto)}
                            aria-label="Sumar una unidad"
                          >
                            <IconPlus size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="pos-tabla__total">{formatearSoles(item.precio * item.cantidad)}</td>
                      <td>
                        <button
                          type="button"
                          className="pos-quitar"
                          onClick={() => quitar(item.idProducto)}
                          aria-label="Quitar producto"
                          title="Quitar"
                        >
                          <IconTrash size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        {/* ---------------- Columna derecha ---------------- */}
        <div className="pos-col">
          <section className="pos-card pos-card--buscador">
            <h2 className="pos-card__titulo">Búsqueda de productos</h2>
            <BuscadorProductos
              productos={productos}
              cantidadEnCanasta={cantidadEnCanasta}
              onAgregar={agregar}
              inputRef={buscadorRef}
            />
          </section>

          <section className="pos-resumen">
            <h2>Resumen económico</h2>
            <div className="pos-resumen__fila">
              <span>Subtotal (op. gravada)</span>
              <span>{formatearSoles(subtotal)}</span>
            </div>
            <div className="pos-resumen__fila">
              <span>I.G.V. (18%)</span>
              <span>{formatearSoles(igv)}</span>
            </div>
            <div className="pos-resumen__total">
              <span>Total a pagar</span>
              <span>{formatearSoles(total)}</span>
            </div>

            <label className="pos-resumen__monto">
              Monto recibido (S/)
              <input
                type="number"
                min="0"
                step="0.10"
                value={esEfectivo ? montoRecibido : total.toFixed(2)}
                onChange={(e) => setMontoRecibido(e.target.value)}
                onKeyDown={(e) => {
                  // Enter en el monto = procesar la venta (si ya está todo listo)
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    procesar();
                  }
                }}
                disabled={!esEfectivo}
                placeholder="0.00"
                className={faltaDinero ? 'pos-resumen__input--error' : ''}
              />
              {esEfectivo && total > 0 && (
                <span className="pos-billetes">
                  {montosRapidos(total).map((monto) => (
                    <button
                      key={monto}
                      type="button"
                      className={Number(montoRecibido) === monto ? 'pos-billetes__op pos-billetes__op--activo' : 'pos-billetes__op'}
                      onClick={() => setMontoRecibido(monto.toFixed(2))}
                    >
                      {monto === Math.round(total * 100) / 100 ? 'Exacto' : `S/ ${monto}`}
                    </button>
                  ))}
                </span>
              )}
              {!esEfectivo && <small>Pago con {metodoSel?.label ?? 'otro medio'}: se cobra el monto exacto.</small>}
              {faltaDinero && <small className="pos-resumen__falta">Faltan {formatearSoles(total - recibido)}</small>}
            </label>

            <div className="pos-resumen__fila pos-resumen__vuelto">
              <span>Vuelto</span>
              <span>{formatearSoles(vuelto)}</span>
            </div>

            {error && <p className="pos-resumen__error">{error}</p>}

            <button
              type="button"
              className="pos-resumen__boton"
              onClick={procesar}
              disabled={!listoParaVender || guardando}
            >
              {guardando ? 'Procesando…' : `Procesar venta${total > 0 ? ` · ${formatearSoles(total)}` : ''}`}
            </button>
            {pendientes.length > 0 && <p className="pos-resumen__pendiente">Falta: {pendientes.join(', ')}.</p>}
            {(canasta.length > 0 || cliente) && (
              <button type="button" className="pos-resumen__limpiar" onClick={nuevaVenta}>
                Vaciar y empezar de nuevo
              </button>
            )}
          </section>
        </div>
      </div>

      {/* ---------------- Últimas ventas ---------------- */}
      <section className="pos-card pos-historial">
        <h2 className="pos-card__titulo">
          Últimas ventas
          <span className="pos-pill">{historial.length} en total</span>
        </h2>
        <div className="pos-historial__scroll">
          <table className="pos-tabla">
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Comprobante</th>
                <th>Método</th>
                <th>Total</th>
                <th>Ticket</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {cargandoHistorial ? (
                <tr>
                  <td colSpan={8} className="pos-tabla__vacio">
                    Cargando…
                  </td>
                </tr>
              ) : historial.length === 0 ? (
                <tr>
                  <td colSpan={8} className="pos-tabla__vacio">
                    Todavía no se registró ninguna venta.
                  </td>
                </tr>
              ) : (
                historial.slice(0, 10).map((venta) => (
                  <tr key={venta.codigo} className={venta.anulada ? 'pos-tabla__fila--anulada' : undefined}>
                    <td>V-{String(venta.codigo).padStart(4, '0')}</td>
                    <td>
                      {venta.fecha
                        ? new Date(venta.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                        : ''}
                    </td>
                    <td>{venta.cliente}</td>
                    <td>{venta.comprobante}</td>
                    <td>{venta.metodoPago}</td>
                    <td className="pos-tabla__total">{formatearSoles(venta.total)}</td>
                    <td>
                      <button
                        type="button"
                        className="pos-enlace pos-enlace--tabla"
                        onClick={() => imprimirVenta(venta.codigo)}
                        disabled={imprimiendo === venta.codigo}
                      >
                        {imprimiendo === venta.codigo ? 'Preparando…' : 'Imprimir'}
                      </button>
                    </td>
                    <td>
                      {venta.anulada ? (
                        <span
                          className="pos-estado pos-estado--anulada"
                          title={venta.anulacion ? `${venta.anulacion.motivo} (${venta.anulacion.usuario ?? ''})` : ''}
                        >
                          Anulada
                        </span>
                      ) : puedeAnular(venta) ? (
                        <button
                          type="button"
                          className="pos-enlace pos-enlace--peligro"
                          onClick={() => manejarAnular(venta)}
                          disabled={anulando === venta.codigo}
                        >
                          {anulando === venta.codigo ? 'Anulando…' : 'Anular'}
                        </button>
                      ) : (
                        <span className="pos-estado">Emitida</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Ventas;
