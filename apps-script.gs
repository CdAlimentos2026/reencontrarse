/**
 * Reencontrarse · formularios de la landing
 *
 * 1. Creá una Google Sheet nueva. Extensiones > Apps Script. Pegá este archivo.
 * 2. Completá EMAIL_AVISO con el mail de quien recibe los avisos.
 * 3. Implementar > Nueva implementación > Aplicación web.
 *    Ejecutar como: yo. Quién tiene acceso: cualquier persona.
 * 4. Copiá la URL que termina en /exec y pegala en index.html, en
 *    ENDPOINT_PARTNERS y ENDPOINT_PARTICIPAR (es la misma para los dos).
 * Si cambiás este código, hacé una implementación nueva para que tome el cambio.
 */
const EMAIL_AVISO = "";   // ej. rodri@dominio.com

const HOJAS = {
  partners: {
    nombre: "Partners",
    campos: ["nombre", "marca", "rubro", "web", "formatos", "presupuesto", "email", "whatsapp"],
    asunto: d => "Nuevo pedido de kit de medios: " + d.marca
  },
  participar: {
    nombre: "Participar",
    campos: ["nombre", "profesion", "matricula", "ciudad", "redes", "pilar", "tema", "historia", "link", "buenos_aires", "email", "whatsapp", "acepto"],
    asunto: d => "Nueva postulación de invitado: " + d.nombre
  }
};
const EXTRA = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "pagina"];

function doPost(e) {
  const bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const conf = HOJAS[d.formulario];
    if (!conf) return salida({ ok: false, error: "formulario desconocido" });
    if (!d.email || !d.nombre) return salida({ ok: false, error: "faltan datos" });

    const libro = SpreadsheetApp.getActiveSpreadsheet();
    const columnas = ["fecha"].concat(conf.campos, EXTRA);
    let hoja = libro.getSheetByName(conf.nombre);
    if (!hoja) {
      hoja = libro.insertSheet(conf.nombre);
      hoja.appendRow(columnas);
      hoja.setFrozenRows(1);
    }
    // El apóstrofo evita que Sheets tome un texto como fórmula
    const limpio = v => { v = String(v == null ? "" : v).slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    hoja.appendRow([new Date()].concat(conf.campos.concat(EXTRA).map(c => limpio(d[c]))));

    if (EMAIL_AVISO) {
      const cuerpo = conf.campos.map(c => c + ": " + (d[c] || "-")).join("\n")
        + "\n\nOrigen: " + (d.utm_source || "directo") + " / " + (d.utm_campaign || "-")
        + "\nPlanilla: " + libro.getUrl();
      MailApp.sendEmail({ to: EMAIL_AVISO, replyTo: d.email, subject: conf.asunto(d), body: cuerpo });
    }
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  } finally {
    bloqueo.releaseLock();
  }
}

function salida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
