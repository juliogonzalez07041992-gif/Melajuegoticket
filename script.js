let apuestas = [];
let juegoActual = '';
let ventas = [];
let egresos = [];
let ultimoMonto = 0;

// Contraseñas
const PASSWORD_INICIO = '0284';
const PASSWORD_EGRESOS = '1307';

// Almacenamiento local
const STORAGE_KEYS = {
  CONFIG: 'mlj_config',
  VENTAS: 'mlj_ventas',
  EGRESOS: 'mlj_egresos',
  APUESTAS_DETALLE: 'mlj_apuestas_detalle'
};

// Verificar contraseña de inicio
function verificarPasswordInicio() {
  const passwordInput = document.getElementById('inicio-password').value;
  if (passwordInput === PASSWORD_INICIO) {
    localStorage.setItem('inicioVerificado', 'true');
    document.getElementById('inicio-container').classList.add('hidden');
    document.querySelector('header').classList.remove('hidden');
    document.querySelector('main').classList.remove('hidden');
    cargarDatos();
  } else {
    alert('Contraseña incorrecta. Intente nuevamente.');
    document.getElementById('inicio-password').value = '';
    document.getElementById('inicio-password').focus();
  }
}

function cargarDatos() {
  const configGuardada = localStorage.getItem(STORAGE_KEYS.CONFIG);
  if (configGuardada) aplicarConfiguracion(JSON.parse(configGuardada));
  const ventasGuardadas = localStorage.getItem(STORAGE_KEYS.VENTAS);
  if (ventasGuardadas) {
    ventas = JSON.parse(ventasGuardadas);
    actualizarTablaVentas();
  }
  const egresosGuardados = localStorage.getItem(STORAGE_KEYS.EGRESOS);
  if (egresosGuardados) {
    egresos = JSON.parse(egresosGuardados);
    actualizarTablaEgresos();
  }
  actualizarBalance();
}

function aplicarConfiguracion(config) {
  document.getElementById('premioLoto').value = config.premioLoto;
  document.getElementById('premioJuega3').value = config.premioJuega3;
  document.getElementById('premioFechas').value = config.premioFechas;
  document.getElementById('premioAdicional').value = config.premioAdicional;
  document.getElementById('montoMin').value = config.montoMin;
  document.getElementById('montoMax').value = config.montoMax;
}

function guardarConfiguracion() {
  const config = {
    premioLoto: parseFloat(document.getElementById('premioLoto').value) || 80,
    premioJuega3: parseFloat(document.getElementById('premioJuega3').value) || 600,
    premioFechas: parseFloat(document.getElementById('premioFechas').value) || 200,
    premioAdicional: parseFloat(document.getElementById('premioAdicional').value) || 80,
    montoMin: parseFloat(document.getElementById('montoMin').value) || 2,
    montoMax: parseFloat(document.getElementById('montoMax').value) || 100
  };
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
  alert("Configuración guardada correctamente");
}

function reiniciarEgresos() {
  crearModalPassword('reiniciarEgresos', PASSWORD_EGRESOS, 'Ingrese la contraseña para reiniciar los egresos:', function() {
    if (egresos.length === 0) {
      alert("No hay egresos para reiniciar");
      return;
    }
    const confirmacion = confirm(`¿Está seguro que desea reiniciar todos los egresos?\n\nTotal egresos: C$ ${egresos.reduce((sum, e) => sum + e.monto, 0).toFixed(2)}\nRegistros: ${egresos.length}\n\nEsta acción no se puede deshacer.`);
    if (confirmacion) {
      egresos = [];
      localStorage.setItem(STORAGE_KEYS.EGRESOS, JSON.stringify(egresos));
      actualizarTablaEgresos();
      actualizarBalance();
      alert("Egresos reiniciados correctamente");
    }
  });
}

function crearModalPassword(accion, passwordCorrecta, mensaje, callbackExitoso) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  `;
  const modal = document.createElement('div');
  modal.style.cssText = `
    background: white;
    padding: 2rem;
    border-radius: 15px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    text-align: center;
    width: 90%;
    max-width: 350px;
  `;
  modal.innerHTML = `
    <h3 style="color: #f08a24; margin-bottom: 1rem;">🔒 Acceso Restringido</h3>
    <p style="margin-bottom: 1.5rem; color: #666;">${mensaje}</p>
    <div style="margin-bottom: 1.5rem;">
      <input type="password" id="modal-password-input" 
             placeholder="Contraseña" 
             style="width: 100%; padding: 0.8rem; font-size: 1rem; 
                    border: 2px solid #ddd; border-radius: 8px;
                    text-align: center; letter-spacing: 0.2rem;"
             maxlength="4">
    </div>
    <div style="display: flex; gap: 1rem; justify-content: center;">
      <button id="modal-aceptar" style="padding: 0.8rem 1.5rem; background: #f08a24; 
              color: white; border: none; border-radius: 8px; cursor: pointer;">
        Aceptar
      </button>
      <button id="modal-cancelar" style="padding: 0.8rem 1.5rem; background: #6c757d; 
              color: white; border: none; border-radius: 8px; cursor: pointer;">
        Cancelar
      </button>
    </div>
  `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  const passwordInput = document.getElementById('modal-password-input');
  passwordInput.focus();
  function verificarPassword() {
    if (passwordInput.value === passwordCorrecta) {
      document.body.removeChild(overlay);
      if (typeof callbackExitoso === 'function') callbackExitoso();
    } else {
      alert("Contraseña incorrecta");
      passwordInput.value = '';
      passwordInput.focus();
    }
  }
  passwordInput.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') verificarPassword();
  });
  document.getElementById('modal-aceptar').addEventListener('click', verificarPassword);
  document.getElementById('modal-cancelar').addEventListener('click', function() {
    document.body.removeChild(overlay);
  });
  overlay.addEventListener('click', function(event) {
    if (event.target === overlay) document.body.removeChild(overlay);
  });
}

// NUEVA FUNCIÓN: determinarSorteo con horario Mañana hasta 10:59
function determinarSorteo() {
  const ahora = new Date();
  const horas = ahora.getHours();
  const minutos = ahora.getMinutes();
  const minutosTotales = horas * 60 + minutos;
  
  // Mañana: 00:00 a 10:59
  if (horas < 11) {
    return "Mañana";
  } 
  // Tarde: 11:00 a 15:00
  else if (horas >= 11 && horas <= 15 && (horas !== 15 || minutos === 0)) {
    return "Tarde";
  } 
  // Tardecita: 15:01 a 18:00
  else if ((horas === 15 && minutos > 0) || (horas >= 16 && horas < 18) || (horas === 18 && minutos === 0)) {
    return "Tardecita";
  } 
  // Noche: después de las 18:01
  else {
    return "Noche";
  }
}

function abrirJuego(juego) {
  juegoActual = juego;
  document.querySelectorAll(".seccion-adicional, #configuracion, main").forEach(el => el.classList.add("hidden"));
  document.getElementById("juegoPanel").classList.remove("hidden");
  const tituloElement = document.getElementById("tituloJuego");
  if (juego === 'adicional') {
    tituloElement.innerHTML = `<input type="text" id="nombreJuego" value="Adicional" class="nombre-juego-input">`;
  } else {
    const titulos = { 'loto': "Loto Diaria", 'juegatres': "Juega Tres", 'fechas': "Fechas" };
    tituloElement.textContent = titulos[juego];
  }
  const sorteoSelect = document.getElementById("sorteo");
  sorteoSelect.innerHTML = juego === 'adicional' ? `
    <option value="Mañana">Mañana</option>
    <option value="Tarde">Tarde</option>
    <option value="Tardecita">Tardecita</option>
    <option value="Noche">Noche</option>
    <option value="Personalizado">Personalizado</option>
  ` : `
    <option value="Mañana">Mañana</option>
    <option value="Tarde">Tarde</option>
    <option value="Tardecita">Tardecita</option>
    <option value="Noche">Noche</option>
  `;
  sorteoSelect.value = determinarSorteo();
  const fechasContainer = document.getElementById("fechasContainer");
  const normalContainer = document.getElementById("normalContainer");
  if (juego === 'fechas') {
    fechasContainer.classList.remove("hidden");
    normalContainer.classList.add("hidden");
  } else {
    fechasContainer.classList.add("hidden");
    normalContainer.classList.remove("hidden");
  }
  cancelarApuestas();
  setTimeout(() => {
    if (juego === 'fechas') document.getElementById("dia").focus();
    else document.getElementById("numero").focus();
  }, 100);
}

function volverAlInicio() {
  document.querySelector("main").classList.remove("hidden");
  document.querySelectorAll(".seccion-adicional, #configuracion, #juegoPanel").forEach(el => el.classList.add("hidden"));
}

function toggleConfiguracion() {
  document.getElementById("configuracion").classList.toggle("hidden");
}

function mostrarSeccion(seccion) {
  document.querySelector("main").classList.add("hidden");
  document.querySelectorAll(".seccion-adicional, #configuracion").forEach(el => el.classList.add("hidden"));
  document.getElementById(seccion).classList.remove("hidden");
  if (seccion === 'ventas') actualizarTablaVentas();
  else if (seccion === 'egresos') actualizarTablaEgresos();
  else if (seccion === 'balance') actualizarBalance();
}

function manejarTeclaNormal(event) {
  if (event.key === 'Enter') {
    const numeroInput = document.getElementById("numero");
    const montoInput = document.getElementById("monto");
    if (!numeroInput.value.trim() && !montoInput.value) {
      numeroInput.focus();
      resaltarError(numeroInput);
    } else if (!numeroInput.value.trim()) {
      numeroInput.focus();
      resaltarError(numeroInput);
    } else if (!montoInput.value) {
      montoInput.focus();
      resaltarError(montoInput);
    } else {
      agregarApuesta();
    }
  }
}

function manejarTeclaFechas(event) {
  if (event.key === 'Enter') {
    const diaInput = document.getElementById("dia");
    const montoFechaInput = document.getElementById("montoFecha");
    if (!diaInput.value && !montoFechaInput.value) {
      diaInput.focus();
      resaltarError(diaInput);
    } else if (!diaInput.value) {
      diaInput.focus();
      resaltarError(diaInput);
    } else if (!montoFechaInput.value) {
      montoFechaInput.focus();
      resaltarError(montoFechaInput);
    } else {
      agregarApuesta();
    }
  }
}

function resaltarError(elemento) {
  elemento.classList.add('campo-error');
  setTimeout(() => elemento.classList.remove('campo-error'), 1000);
}

function agregarApuesta() {
  if (juegoActual === 'fechas') agregarApuestaFecha();
  else agregarApuestaNormal();
}

function agregarApuestaNormal() {
  const numeroInput = document.getElementById("numero");
  const montoInput = document.getElementById("monto");
  const numero = numeroInput.value.trim();
  let monto = parseFloat(montoInput.value);
  const sorteo = document.getElementById("sorteo").value;
  const montoMin = parseFloat(document.getElementById("montoMin").value) || 2;
  const montoMax = parseFloat(document.getElementById("montoMax").value) || 100;

  if (!numero) { alert("Ingrese un número válido"); numeroInput.focus(); return; }
  if (isNaN(monto)) {
    if (ultimoMonto > 0) { monto = ultimoMonto; montoInput.value = ultimoMonto; }
    else { alert("Ingrese un monto válido"); montoInput.focus(); return; }
  } else { ultimoMonto = monto; }

  let rango, digitos;
  if (juegoActual === 'loto' || juegoActual === 'adicional') { rango = [0, 99]; digitos = 2; }
  else if (juegoActual === 'juegatres') { rango = [0, 999]; digitos = 3; }
  else { rango = [0, 99]; digitos = 2; }

  const numVal = parseInt(numero);
  if (numVal < rango[0] || numVal > rango[1]) {
    alert(`Número inválido. Debe estar entre ${String(rango[0]).padStart(digitos, '0')} y ${String(rango[1]).padStart(digitos, '0')}`);
    numeroInput.focus(); return;
  }
  const numeroFormateado = numero.padStart(digitos, '0');
  if (numeroFormateado.length !== digitos) {
    alert(`El número debe tener exactamente ${digitos} dígitos`);
    numeroInput.focus(); return;
  }
  if (monto < montoMin || monto > montoMax) {
    alert(`Monto inválido. Debe estar entre C$ ${montoMin} y C$ ${montoMax}`);
    montoInput.focus(); return;
  }

  const apuestaExistente = apuestas.find(ap => ap.numero === numeroFormateado && ap.sorteo === sorteo && ap.tipo === juegoActual);
  if (apuestaExistente) {
    apuestaExistente.monto += monto;
    alert(`Se sumó C$${monto} al número ${numeroFormateado} existente. Total: C$${apuestaExistente.monto}`);
  } else {
    apuestas.push({ tipo: juegoActual, numero: numeroFormateado, monto, sorteo });
  }
  mostrarApuestas();
  actualizarTotalAcumulado();
  numeroInput.value = "";
  numeroInput.focus();
}

function agregarApuestaFecha() {
  const diaInput = document.getElementById("dia");
  const mesSelect = document.getElementById("mes");
  const montoInput = document.getElementById("montoFecha");
  const dia = parseInt(diaInput.value);
  const mes = mesSelect.value;
  const monto = parseFloat(montoInput.value);
  const sorteo = document.getElementById("sorteo").value;
  const montoMin = parseFloat(document.getElementById("montoMin").value) || 2;
  const montoMax = parseFloat(document.getElementById("montoMax").value) || 100;

  if (isNaN(dia) || dia < 1 || dia > 31) { alert("Día inválido. Debe ser un número entre 1 y 31"); diaInput.focus(); diaInput.select(); return; }
  if (!mes) { alert("Seleccione un mes válido (Enero a Diciembre)"); mesSelect.focus(); return; }
  if (isNaN(monto) || monto < montoMin || monto > montoMax) { alert(`Monto inválido. Debe estar entre C$ ${montoMin} y C$ ${montoMax}`); montoInput.focus(); montoInput.select(); return; }

  const diaFormateado = dia.toString().padStart(2, '0');
  const numeroCompleto = `${diaFormateado}-${mes}`;
  const apuestaExistente = apuestas.find(ap => ap.numero === numeroCompleto && ap.sorteo === sorteo && ap.tipo === 'fechas');
  if (apuestaExistente) {
    apuestaExistente.monto += monto;
    alert(`Se sumó C$${monto} a la fecha ${numeroCompleto} existente. Total: C$${apuestaExistente.monto}`);
  } else {
    apuestas.push({ tipo: 'fechas', numero: numeroCompleto, monto, sorteo });
  }
  mostrarApuestas();
  actualizarTotalAcumulado();
  diaInput.value = "";
  montoInput.value = "";
  diaInput.focus();
}

function mostrarApuestas() {
  const lista = document.getElementById("listaApuestas");
  lista.innerHTML = "";
  apuestas.forEach((ap, i) => {
    const div = document.createElement("div");
    div.className = "apuesta-item";
    div.innerHTML = `<span>${ap.numero} - C$ ${ap.monto.toFixed(2)}</span><button onclick="eliminarApuesta(${i})">X</button>`;
    lista.appendChild(div);
  });
}

function actualizarTotalAcumulado() {
  const total = apuestas.reduce((sum, apuesta) => sum + apuesta.monto, 0);
  document.querySelector(".total-acumulado").textContent = `Total: C$ ${total.toFixed(2)}`;
}

function eliminarApuesta(index) {
  apuestas.splice(index, 1);
  mostrarApuestas();
  actualizarTotalAcumulado();
}

function cancelarApuestas() {
  apuestas = [];
  mostrarApuestas();
  actualizarTotalAcumulado();
}

function generarCodigo() {
  return "MLJ-" + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function calcularPremio(tipo, monto) {
  const premios = {
    'loto': parseFloat(document.getElementById('premioLoto').value) || 80,
    'juegatres': parseFloat(document.getElementById('premioJuega3').value) || 600,
    'fechas': parseFloat(document.getElementById('premioFechas').value) || 200,
    'adicional': parseFloat(document.getElementById('premioAdicional').value) || 80
  };
  return monto * premios[tipo];
}

function guardarDetalleApuestas(codigo, apuestasDetalle) {
  let detalles = JSON.parse(localStorage.getItem(STORAGE_KEYS.APUESTAS_DETALLE) || '{}');
  detalles[codigo] = apuestasDetalle;
  localStorage.setItem(STORAGE_KEYS.APUESTAS_DETALLE, JSON.stringify(detalles));
}

function obtenerDetalleApuestas(codigo) {
  const detalles = JSON.parse(localStorage.getItem(STORAGE_KEYS.APUESTAS_DETALLE) || '{}');
  return detalles[codigo] || [];
}

// Mostrar opciones de factura (WhatsApp o Ticket)
function mostrarOpcionesFactura() {
  if (apuestas.length === 0) {
    alert("Agrega al menos una apuesta");
    return;
  }
  const overlay = document.createElement('div');
  overlay.style.cssText = `position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; justify-content:center; align-items:center; z-index:1000;`;
  const modal = document.createElement('div');
  modal.style.cssText = `background:white; padding:2rem; border-radius:15px; box-shadow:0 10px 30px rgba(0,0,0,0.3); text-align:center; width:90%; max-width:350px;`;
  modal.innerHTML = `
    <h3 style="color:#f08a24; margin-bottom:1rem;">📄 Opciones de Factura</h3>
    <p style="margin-bottom:1.5rem; color:#666;">Seleccione cómo desea obtener la factura</p>
    <div style="display:flex; gap:1rem; justify-content:center; flex-wrap:wrap;">
      <button id="opcion-whatsapp" style="padding:0.8rem 1.5rem; background:#25D366; color:white; border:none; border-radius:8px; cursor:pointer; font-weight:bold;">📱 WhatsApp</button>
      <button id="opcion-ticket" style="padding:0.8rem 1.5rem; background:#6c757d; color:white; border:none; border-radius:8px; cursor:pointer; font-weight:bold;">🧾 Ticket (Imprimir)</button>
      <button id="opcion-cancelar" style="padding:0.8rem 1.5rem; background:#dc3545; color:white; border:none; border-radius:8px; cursor:pointer;">Cancelar</button>
    </div>
  `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  document.getElementById('opcion-whatsapp').addEventListener('click', () => {
    document.body.removeChild(overlay);
    generarFacturaYcompartir('whatsapp');
  });
  document.getElementById('opcion-ticket').addEventListener('click', () => {
    document.body.removeChild(overlay);
    generarFacturaYcompartir('ticket');
  });
  document.getElementById('opcion-cancelar').addEventListener('click', () => {
    document.body.removeChild(overlay);
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) document.body.removeChild(overlay);
  });
}

// Genera la factura y la procesa según opción
function generarFacturaYcompartir(opcion) {
  const fecha = new Date();
  const fechaTexto = fecha.toLocaleDateString();
  const horaTexto = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sorteo = document.getElementById("sorteo").value;
  const codigo = generarCodigo();
  const total = apuestas.reduce((sum, ap) => sum + ap.monto, 0);
  const nombreJuego = juegoActual === 'adicional' ? 
    document.getElementById("nombreJuego").value || 'Adicional' : 
    juegoActual === 'loto' ? 'Loto Diaria' : 
    juegoActual === 'juegatres' ? 'Juega Tres' : 'Fechas';

  // Construir HTML de la factura (idéntico al original)
  const facturaHtml = `
    <div id="facturaParaProcesar" style="font-family: 'Segoe UI', sans-serif; background: #fff8dc; padding: 1.5rem; border: 4px dashed #f08a24; width: 320px; text-align: center; margin: 0 auto;">
      <h2 style="margin:0 0 0.5rem 0;">🎯 Me <span style="color:#38a3a5">la Juego</span> 🤑</h2>
      <p style="margin:0.3rem 0;">
        <strong>${nombreJuego}</strong><br>
        Fecha: ${fechaTexto} - ${horaTexto}<br>
        <strong>Sorteo: ${sorteo}</strong>
      </p>
      <table style="width:100%; border-collapse: collapse; margin: 1rem 0;">
        <thead><tr style="background: #f08a24; color: white;"><th style="padding:0.5rem;">Número</th><th style="padding:0.5rem;">Monto</th><th style="padding:0.5rem;">Premio</th></tr></thead>
        <tbody>
          ${apuestas.map(ap => `<tr style="border-bottom:1px solid #ddd;"><td style="padding:0.5rem;">${ap.numero}</td><td style="padding:0.5rem;">C$ ${ap.monto.toFixed(2)}</td><td style="padding:0.5rem;">C$ ${calcularPremio(ap.tipo, ap.monto).toFixed(2)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div style="margin-top:1rem; font-weight:bold;">Total apostado: C$ ${total.toFixed(2)}</div>
      <div style="margin-top:0.5rem;">Código: ${codigo}</div>
    </div>
  `;

  if (opcion === 'whatsapp') {
    // Descargar imagen (como antes)
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = facturaHtml;
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    document.body.appendChild(tempDiv);
    const elemento = tempDiv.querySelector('#facturaParaProcesar');
    html2canvas(elemento, { scale: 2 }).then(canvas => {
      document.body.removeChild(tempDiv);
      const link = document.createElement('a');
      link.download = `${codigo}.png`;
      link.href = canvas.toDataURL();
      link.click();
      alert("Imagen descargada. Ábrela y compártela por WhatsApp cuando lo desees.");
    }).catch(err => {
      console.error(err);
      alert("Error al generar la imagen. Intente de nuevo.");
    });
  } 
  else if (opcion === 'ticket') {
    // Impresión térmica optimizada para PT-210 (58mm)
    imprimirTicketTermico(nombreJuego, fechaTexto, horaTexto, sorteo, codigo, total, apuestas);
  }

  // Guardar venta (siempre)
  const nuevaVenta = {
    codigo, fecha: fechaTexto, hora: horaTexto, sorteo, total, nombreJuego,
    timestamp: fecha.getTime(), apuestasCount: apuestas.length
  };
  const apuestasDetalle = apuestas.map(ap => ({ ...ap, premio: calcularPremio(ap.tipo, ap.monto) }));
  ventas.push(nuevaVenta);
  guardarDetalleApuestas(codigo, apuestasDetalle);
  localStorage.setItem(STORAGE_KEYS.VENTAS, JSON.stringify(ventas));
  
  cancelarApuestas();
  volverAlInicio();
}

// Función para impresión térmica compatible con PT-210 (58mm)
function imprimirTicketTermico(nombreJuego, fechaTexto, horaTexto, sorteo, codigo, total, apuestas) {
  const linea = '-'.repeat(32);
  const items = apuestas.map(ap => {
    return `${ap.numero.padEnd(12)} C$${ap.monto.toFixed(2).padStart(8)}  C$${calcularPremio(ap.tipo, ap.monto).toFixed(2).padStart(8)}`;
  }).join('\n');
  
  const ticketHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Ticket - Me la Juego</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Courier New', 'Lucida Console', monospace;
          font-size: 10pt;
          width: 58mm;
          margin: 0 auto;
          padding: 2mm;
          background: white;
          color: black;
        }
        .ticket {
          width: 100%;
          text-align: center;
        }
        .titulo {
          font-size: 14pt;
          font-weight: bold;
          margin-bottom: 4px;
        }
        .subtitulo {
          font-size: 12pt;
          font-weight: bold;
          margin-bottom: 6px;
        }
        .info {
          margin: 3px 0;
          font-size: 9pt;
        }
        .linea {
          font-family: monospace;
          letter-spacing: 0;
          font-size: 9pt;
        }
        .resaltado {
          font-weight: bold;
          margin-top: 6px;
          border-top: 1px dashed black;
          padding-top: 4px;
        }
        .item {
          display: flex;
          justify-content: space-between;
          font-size: 9pt;
          margin: 2px 0;
        }
        .encabezado {
          display: flex;
          justify-content: space-between;
          font-weight: bold;
          border-bottom: 1px dotted black;
          margin-bottom: 4px;
          padding-bottom: 2px;
        }
        @media print {
          body {
            margin: 0;
            padding: 0;
          }
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <div class="ticket">
        <div class="titulo">🎯 ME LA JUEGO 🤑</div>
        <div class="subtitulo">${nombreJuego}</div>
        <div class="info">${fechaTexto} - ${horaTexto}</div>
        <div class="info">Sorteo: ${sorteo}</div>
        <div class="linea">${linea}</div>
        <div class="encabezado">
          <span>NUMERO</span><span>MONTO</span><span>PREMIo</span>
        </div>
        ${apuestas.map(ap => `
          <div class="item">
            <span>${ap.numero}</span>
            <span>C$${ap.monto.toFixed(2)}</span>
            <span>C$${calcularPremio(ap.tipo, ap.monto).toFixed(2)}</span>
          </div>
        `).join('')}
        <div class="linea">${linea}</div>
        <div class="resaltado">Total apostado: C$${total.toFixed(2)}</div>
        <div class="info">Código: ${codigo}</div>
        <div class="linea">${linea}</div>
        <div class="info">¡Gracias por su preferencia!</div>
      </div>
    </body>
    </html>
  `;
  
  const ventanaImpresion = window.open('', '_blank');
  if (!ventanaImpresion) {
    alert("Por favor, permita las ventanas emergentes para imprimir el ticket.");
    return;
  }
  ventanaImpresion.document.write(ticketHtml);
  ventanaImpresion.document.close();
  ventanaImpresion.focus();
  ventanaImpresion.print();
}

// ========== FUNCIONES PARA REVISIÓN Y GESTIÓN DE VENTAS ==========

function actualizarTablaVentas() {
  const cuerpoTabla = document.getElementById("cuerpoTablaVentas");
  cuerpoTabla.innerHTML = "";
  let totalVentas = 0;
  const ventasOrdenadas = [...ventas].sort((a, b) => b.timestamp - a.timestamp);
  ventasOrdenadas.forEach(venta => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${venta.codigo}</td><td>${venta.fecha}</td><td>${venta.hora}</td><td>${venta.sorteo}</td><td>C$ ${venta.total.toFixed(2)}</td>
      <td><button class="btn-ver" onclick="verFactura('${venta.codigo}')">👁️ Ver</button><button class="btn-eliminar" onclick="eliminarVenta('${venta.codigo}')">❌</button></td>
    `;
    cuerpoTabla.appendChild(fila);
    totalVentas += venta.total;
  });
  document.getElementById("totalVentas").textContent = `C$ ${totalVentas.toFixed(2)}`;
}

function verFactura(codigo) {
  const venta = ventas.find(v => v.codigo === codigo);
  if (!venta) { alert("No se encontró la venta"); return; }
  const apuestasDetalle = obtenerDetalleApuestas(codigo);
  const overlay = document.createElement('div');
  overlay.style.cssText = `position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); display:flex; justify-content:center; align-items:center; z-index:2000; padding:1rem;`;
  const modal = document.createElement('div');
  modal.style.cssText = `background:white; border-radius:15px; width:100%; max-width:500px; max-height:90vh; overflow-y:auto; box-shadow:0 15px 40px rgba(0,0,0,0.4);`;
  let html = `
    <div style="padding:2rem;">
      <div style="text-align:center; margin-bottom:1.5rem;"><h2 style="color:#f08a24;">🎯 Me la Juego 🤑</h2><h3 style="color:#38a3a5;">Factura Detallada</h3></div>
      <div style="background:#fff8dc; padding:1rem; border-radius:8px; margin-bottom:1.5rem; border:2px dashed #f08a24;">
        <p><strong>Código:</strong> ${venta.codigo}</p><p><strong>Fecha:</strong> ${venta.fecha} - ${venta.hora}</p>
        <p><strong>Sorteo:</strong> ${venta.sorteo}</p><p><strong>Juego:</strong> ${venta.nombreJuego}</p>
        <p><strong>Total Invertido:</strong> C$ ${venta.total.toFixed(2)}</p>
        <p><strong>Cantidad de Apuestas:</strong> ${venta.apuestasCount || apuestasDetalle.length}</p>
      </div>
      <div><h4 style="color:#f08a24; text-align:center;">Apuestas Realizadas:</h4>
      <table style="width:100%; border-collapse:collapse;"><thead><tr style="background:#f08a24; color:white;"><th>Número</th><th>Monto</th><th>Premio</th></tr></thead><tbody>
        ${apuestasDetalle.map(ap => `<tr><td>${ap.numero}</td><td>C$ ${ap.monto.toFixed(2)}</td><td>C$ ${ap.premio.toFixed(2)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td>Total Invertido</td><td colspan="2">C$ ${venta.total.toFixed(2)}</td></tr></tfoot></table></div>
      <div style="text-align:center; margin-top:2rem;">
        <button id="volverJugar" style="padding:0.8rem 2rem; background:#38a3a5; color:white; border:none; border-radius:8px; margin-right:1rem;">🔄 Volver a Jugar</button>
        <button id="cerrarFactura" style="padding:0.8rem 2rem; background:#f08a24; color:white; border:none; border-radius:8px;">Cerrar</button>
      </div>
    </div>
  `;
  modal.innerHTML = html;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  document.getElementById('cerrarFactura').addEventListener('click', () => document.body.removeChild(overlay));
  document.getElementById('volverJugar').addEventListener('click', () => {
    const { codigo: nuevoCodigo, total: nuevoTotal, sorteoActual } = crearNuevaVentaDesdeFactura(apuestasDetalle, venta.nombreJuego);
    document.body.removeChild(overlay);
    alert(`✅ Nueva factura creada con éxito!\n\n📝 Código: ${nuevoCodigo}\n💰 Total: C$ ${nuevoTotal.toFixed(2)}\n🎯 Sorteo: ${sorteoActual}\n\nLa factura se descargará automáticamente.`);
  });
  overlay.addEventListener('click', (event) => { if (event.target === overlay) document.body.removeChild(overlay); });
}

// Función para "Volver a Jugar" (usa mismo estilo de factura original)
function crearNuevaVentaDesdeFactura(apuestasDetalle, nombreJuego) {
  const fecha = new Date();
  const fechaTexto = fecha.toLocaleDateString();
  const horaTexto = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sorteoActual = determinarSorteo();
  const codigo = generarCodigo();
  const total = apuestasDetalle.reduce((sum, ap) => sum + ap.monto, 0);
  
  const nuevaVenta = {
    codigo, fecha: fechaTexto, hora: horaTexto, sorteo: sorteoActual, total, nombreJuego,
    timestamp: fecha.getTime(), apuestasCount: apuestasDetalle.length
  };
  ventas.push(nuevaVenta);
  localStorage.setItem(STORAGE_KEYS.VENTAS, JSON.stringify(ventas));
  
  const nuevasApuestasDetalle = apuestasDetalle.map(ap => ({ ...ap, sorteo: sorteoActual, premio: calcularPremio(ap.tipo, ap.monto) }));
  guardarDetalleApuestas(codigo, nuevasApuestasDetalle);
  
  // Generar factura con estilo original (igual que WhatsApp)
  const facturaHtml = `
    <div id="facturaPreviewClone" style="font-family: 'Segoe UI', sans-serif; background: #fff8dc; padding: 1.5rem; border: 4px dashed #f08a24; width: 320px; text-align: center; margin: 0 auto;">
      <h2 style="margin:0 0 0.5rem 0;">🎯 Me <span style="color:#38a3a5">la Juego</span> 🤑</h2>
      <p style="margin:0.3rem 0;">
        <strong>${nombreJuego}</strong><br>
        Fecha: ${fechaTexto} - ${horaTexto}<br>
        <strong>Sorteo: ${sorteoActual}</strong>
      </p>
      <table style="width:100%; border-collapse: collapse; margin: 1rem 0;">
        <thead><tr style="background: #f08a24; color: white;"><th style="padding:0.5rem;">Número</th><th style="padding:0.5rem;">Monto</th><th style="padding:0.5rem;">Premio</th></tr></thead>
        <tbody>
          ${nuevasApuestasDetalle.map(ap => `<tr style="border-bottom:1px solid #ddd;"><td style="padding:0.5rem;">${ap.numero}</td><td style="padding:0.5rem;">C$ ${ap.monto.toFixed(2)}</td><td style="padding:0.5rem;">C$ ${ap.premio.toFixed(2)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div style="margin-top:1rem; font-weight:bold;">Total apostado: C$ ${total.toFixed(2)}</div>
      <div style="margin-top:0.5rem;">Código: ${codigo}</div>
    </div>
  `;
  
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = facturaHtml;
  tempDiv.style.position = 'absolute';
  tempDiv.style.left = '-9999px';
  document.body.appendChild(tempDiv);
  const elemento = tempDiv.querySelector('#facturaPreviewClone');
  html2canvas(elemento, { scale: 2 }).then(canvas => {
    document.body.removeChild(tempDiv);
    const link = document.createElement('a');
    link.download = `${codigo}.png`;
    link.href = canvas.toDataURL();
    link.click();
  }).catch(err => {
    console.error(err);
    alert("Error al generar la imagen de la factura.");
  });
  
  actualizarTablaVentas();
  actualizarBalance();
  return { codigo, total, sorteoActual };
}

function eliminarVenta(codigo) {
  crearModalPassword('eliminarVenta', PASSWORD_EGRESOS, 'Ingrese la contraseña para eliminar esta venta:', function() {
    const index = ventas.findIndex(v => v.codigo === codigo);
    if (index === -1) return;
    ventas.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.VENTAS, JSON.stringify(ventas));
    let detalles = JSON.parse(localStorage.getItem(STORAGE_KEYS.APUESTAS_DETALLE) || '{}');
    delete detalles[codigo];
    localStorage.setItem(STORAGE_KEYS.APUESTAS_DETALLE, JSON.stringify(detalles));
    actualizarTablaVentas();
    actualizarBalance();
    alert("Venta eliminada correctamente");
  });
}

function reiniciarVentas() {
  crearModalPassword('reiniciarVentas', PASSWORD_EGRESOS, 'Ingrese la contraseña para reiniciar las ventas:', function() {
    const totalVentas = ventas.reduce((sum, v) => sum + v.total, 0);
    const confirmacion = confirm(`¿Está seguro que desea reiniciar todas las ventas?\n\nTotal ventas: C$ ${totalVentas.toFixed(2)}\nRegistros: ${ventas.length}\n\nEsta acción no se puede deshacer.`);
    if (confirmacion) {
      ventas = [];
      localStorage.setItem(STORAGE_KEYS.VENTAS, JSON.stringify(ventas));
      localStorage.setItem(STORAGE_KEYS.APUESTAS_DETALLE, JSON.stringify({}));
      actualizarTablaVentas();
      actualizarBalance();
      alert("Ventas reiniciadas correctamente");
    }
  });
}

function agregarEgreso() {
  const montoInput = document.getElementById("montoEgreso");
  const monto = parseFloat(montoInput.value);
  if (isNaN(monto) || monto <= 0) { alert("Ingrese un monto válido mayor a 0"); return; }
  const fecha = new Date();
  const fechaTexto = fecha.toLocaleDateString();
  const horaTexto = fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const nuevoEgreso = { fecha: fechaTexto, hora: horaTexto, monto, timestamp: fecha.getTime() };
  egresos.push(nuevoEgreso);
  localStorage.setItem(STORAGE_KEYS.EGRESOS, JSON.stringify(egresos));
  montoInput.value = "";
  actualizarTablaEgresos();
  actualizarBalance();
}

function actualizarTablaEgresos() {
  const cuerpoTabla = document.getElementById("cuerpoTablaEgresos");
  cuerpoTabla.innerHTML = "";
  let totalEgresos = 0;
  egresos.forEach((egreso, index) => {
    const fila = document.createElement("tr");
    fila.innerHTML = `<td>${egreso.fecha}</td><td>${egreso.hora}</td><td>C$ ${egreso.monto.toFixed(2)}</td><td><button onclick="eliminarEgreso(${index})">X</button></td>`;
    cuerpoTabla.appendChild(fila);
    totalEgresos += egreso.monto;
  });
  document.getElementById("totalEgresos").textContent = `C$ ${totalEgresos.toFixed(2)}`;
}

function eliminarEgreso(index) {
  crearModalPassword('eliminarEgreso', PASSWORD_EGRESOS, 'Ingrese la contraseña para eliminar este egreso:', function() {
    egresos.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.EGRESOS, JSON.stringify(egresos));
    actualizarTablaEgresos();
    actualizarBalance();
    alert("Egreso eliminado correctamente");
  });
}

function actualizarBalance() {
  const totalVentas = ventas.reduce((sum, venta) => sum + venta.total, 0);
  const totalEgresos = egresos.reduce((sum, egreso) => sum + egreso.monto, 0);
  const balance = totalVentas - totalEgresos;
  document.getElementById("resumenVentas").textContent = `C$ ${totalVentas.toFixed(2)}`;
  document.getElementById("resumenEgresos").textContent = `C$ ${totalEgresos.toFixed(2)}`;
  const balanceSpan = document.getElementById("totalBalance");
  balanceSpan.textContent = `C$ ${balance.toFixed(2)}`;
  balanceSpan.style.color = balance < 0 ? "#e63946" : "#2a9d8f";
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
  const inicioVerificado = localStorage.getItem('inicioVerificado');
  if (!inicioVerificado) {
    document.getElementById('inicio-container').classList.remove('hidden');
    document.getElementById('inicio-password').focus();
  } else {
    document.getElementById('inicio-container').classList.add('hidden');
    document.querySelector('header').classList.remove('hidden');
    document.querySelector('main').classList.remove('hidden');
    cargarDatos();
  }
});