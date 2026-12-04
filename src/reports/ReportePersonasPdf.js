'use strict';

const PDFDocument = require('pdfkit');
const GeneradorReporte = require('./GeneradorReporte');

const COLOR = Object.freeze({
  titulo: '#1e3a8a',
  texto: '#1f2937',
  suave: '#6b7280',
  linea: '#d1d5db',
  encabezadoTabla: '#e0e7ff',
  filaAlterna: '#f8fafc'
});

const MARGEN = Object.freeze({ superior: 50, inferior: 60, izquierdo: 50, derecho: 50 });
const RELLENO = Object.freeze({ horizontal: 6, vertical: 4 });

// Las fuentes estándar de PDF (Helvetica) usan la codificación WinAnsi: tildes, eñes,
// ¿ ¡ « » y comillas tipográficas están incluidas. Los espacios especiales que produce
// Intl (U+202F en "p. m.") se cambian por espacios normales y cualquier carácter fuera
// de WinAnsi por "?", para que ningún texto salga con símbolos extraños.
const WINANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
function textoPdf(valor) {
  return Array.from(
    String(valor ?? '')
      .normalize('NFC')
      .replace(/[ -​  　]/g, ' ')
  )
    .map((c) => {
      const codigo = c.codePointAt(0);
      if ((codigo >= 0x20 && codigo <= 0x7e) || (codigo >= 0xa0 && codigo <= 0xff) || WINANSI_EXTRA.has(c)) return c;
      return c === '\n' ? ' ' : '?';
    })
    .join('');
}

// Reporte de todas las personas activas: título, fecha y hora de generación, cuenta que
// lo pidió y total; por persona: nombre, fecha de nacimiento, edad y ciudad, con sus
// teléfonos y perfiles ("Sin registros" si no tiene). Paginado "Página X de Y".
class ReportePersonasPdf extends GeneradorReporte {
  #zonaHoraria;

  constructor({ zonaHoraria }) {
    super();
    this.#zonaHoraria = zonaHoraria;
  }

  get tipoContenido() {
    return 'application/pdf';
  }

  // reporte_personas_AAAA-MM-DD.pdf (fecha en la zona horaria configurada)
  nombreArchivo(fecha) {
    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: this.#zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
    return `reporte_personas_${dia}.pdf`;
  }

  generar({ personas, solicitante, fecha }) {
    return new Promise((resolver, rechazar) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: MARGEN.superior, bottom: MARGEN.inferior, left: MARGEN.izquierdo, right: MARGEN.derecho },
          bufferPages: true, // para escribir "Página X de Y" al final
          info: { Title: 'Reporte de personal', Author: 'srv-reportes', Subject: 'Personas activas registradas', CreationDate: fecha }
        });
        const partes = [];
        doc.on('data', (parte) => partes.push(parte));
        doc.on('end', () => resolver(Buffer.concat(partes)));
        doc.on('error', rechazar);

        this.#encabezado(doc, { total: personas.length, solicitante, fecha });
        if (personas.length === 0) {
          this.#sinPersonas(doc);
        } else {
          personas.forEach((persona, indice) => this.#persona(doc, persona, indice + 1));
        }
        this.#piesDePagina(doc);
        doc.end();
      } catch (error) {
        rechazar(error);
      }
    });
  }

  // ---------------------------------------------------------------- utilidades

  #ancho(doc) {
    return doc.page.width - doc.page.margins.left - doc.page.margins.right;
  }

  #limite(doc) {
    return doc.page.height - doc.page.margins.bottom;
  }

  // Salta de página si lo que sigue no cabe completo en la actual
  #asegurarEspacio(doc, alto) {
    if (doc.y + alto > this.#limite(doc)) {
      doc.addPage();
    }
  }

  #fechaHora(fecha) {
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: this.#zonaHoraria,
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(fecha);
  }

  #fechaCorta(fechaIso) {
    if (!fechaIso) return 'Sin dato';
    const [anio, mes, dia] = fechaIso.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  #lineaHorizontal(doc, color = COLOR.linea, grosor = 0.8) {
    const y = doc.y;
    doc.save().moveTo(doc.page.margins.left, y).lineTo(doc.page.width - doc.page.margins.right, y).lineWidth(grosor).strokeColor(color).stroke().restore();
  }

  // ---------------------------------------------------------------- secciones

  #encabezado(doc, { total, solicitante, fecha }) {
    const x = doc.page.margins.left;
    const ancho = this.#ancho(doc);

    doc.font('Helvetica-Bold').fontSize(20).fillColor(COLOR.titulo).text(textoPdf('Reporte de personal registrado'), x, doc.y, { width: ancho });
    doc.moveDown(0.15);
    doc.font('Helvetica').fontSize(10).fillColor(COLOR.suave).text(textoPdf('Gestión de Personal · Personas activas con sus teléfonos y perfiles sociales'), { width: ancho });
    doc.moveDown(0.8);

    const datos = [
      ['Fecha y hora de generación', `${this.#fechaHora(fecha)} (${this.#zonaHoraria})`],
      ['Solicitado por', solicitante || 'Sin dato'],
      ['Total de personas', String(total)]
    ];
    for (const [etiqueta, valor] of datos) {
      const y = doc.y;
      doc.font('Helvetica-Bold').fontSize(10).fillColor(COLOR.texto).text(textoPdf(`${etiqueta}:`), x, y, { width: 165 });
      const altoEtiqueta = doc.y - y;
      doc.font('Helvetica').fontSize(10).fillColor(COLOR.texto).text(textoPdf(valor), x + 170, y, { width: ancho - 170 });
      doc.y = Math.max(doc.y, y + altoEtiqueta) + 2;
    }

    doc.x = x;
    doc.moveDown(0.6);
    this.#lineaHorizontal(doc, COLOR.titulo, 1.2);
    doc.moveDown(1);
  }

  #sinPersonas(doc) {
    const x = doc.page.margins.left;
    const ancho = this.#ancho(doc);
    const mensaje = textoPdf('No hay personas activas registradas en el sistema.');
    doc.font('Helvetica-Oblique').fontSize(12);
    const alto = doc.heightOfString(mensaje, { width: ancho - 24 }) + 24;
    const y = doc.y;
    doc.save().roundedRect(x, y, ancho, alto, 6).fillAndStroke(COLOR.filaAlterna, COLOR.linea).restore();
    doc.fillColor(COLOR.suave).text(mensaje, x + 12, y + 12, { width: ancho - 24, align: 'center' });
    doc.x = x;
    doc.y = y + alto;
  }

  #persona(doc, persona, numero) {
    const x = doc.page.margins.left;
    const ancho = this.#ancho(doc);

    const nombre = textoPdf(`${numero}. ${persona.nombreCompleto}`);
    const edad = persona.edad === null ? 'Sin dato' : `${persona.edad} años`;
    const detalle = textoPdf(
      `Fecha de nacimiento: ${this.#fechaCorta(persona.fechaNacimiento)}   ·   Edad: ${edad}   ·   Ciudad: ${persona.ciudad || 'Sin dato'}`
    );

    // El nombre no queda solo al final de una página: se exige espacio para el nombre,
    // los datos y el inicio de la primera tabla
    doc.font('Helvetica-Bold').fontSize(13);
    const altoNombre = doc.heightOfString(nombre, { width: ancho });
    doc.font('Helvetica').fontSize(9.5);
    const altoDetalle = doc.heightOfString(detalle, { width: ancho });
    this.#asegurarEspacio(doc, altoNombre + altoDetalle + 70);

    doc.font('Helvetica-Bold').fontSize(13).fillColor(COLOR.texto).text(nombre, x, doc.y, { width: ancho });
    doc.moveDown(0.15);
    doc.font('Helvetica').fontSize(9.5).fillColor(COLOR.suave).text(detalle, x, doc.y, { width: ancho });
    doc.moveDown(0.6);

    this.#tabla(doc, {
      titulo: 'Teléfonos',
      columnas: [
        { titulo: 'Número', proporcion: 0.45 },
        { titulo: 'Tipo', proporcion: 0.3 },
        { titulo: 'Activo', proporcion: 0.25 }
      ],
      filas: persona.telefonos.map((t) => [t.numero, t.tipo, t.activo ? 'Sí' : 'No'])
    });

    this.#tabla(doc, {
      titulo: 'Perfiles sociales',
      columnas: [
        { titulo: 'Red social', proporcion: 0.28 },
        { titulo: 'Dirección del perfil', proporcion: 0.72 }
      ],
      filas: persona.perfiles.map((p) => [p.red, p.url])
    });

    doc.moveDown(0.4);
    this.#lineaHorizontal(doc);
    doc.moveDown(0.9);
  }

  // Tabla con alto de fila calculado según el texto más largo de la fila: si una
  // dirección es larga, la fila crece en vez de cortarse o montarse sobre la siguiente.
  #tabla(doc, { titulo, columnas, filas }) {
    const x = doc.page.margins.left;
    const ancho = this.#ancho(doc);
    const anchos = columnas.map((c) => c.proporcion * ancho);
    const tamanoTexto = 9.5;

    const altoFila = (celdas, fuente) => {
      doc.font(fuente).fontSize(tamanoTexto);
      return Math.max(...celdas.map((celda, i) => doc.heightOfString(textoPdf(celda), { width: anchos[i] - 2 * RELLENO.horizontal }))) + 2 * RELLENO.vertical;
    };

    const dibujarFila = (celdas, { fuente, fondo, colorTexto }) => {
      const alto = altoFila(celdas, fuente);
      const y = doc.y;
      if (fondo) {
        doc.save().rect(x, y, ancho, alto).fill(fondo).restore();
      }
      let columnaX = x;
      celdas.forEach((celda, i) => {
        doc.font(fuente).fontSize(tamanoTexto).fillColor(colorTexto).text(textoPdf(celda), columnaX + RELLENO.horizontal, y + RELLENO.vertical, {
          width: anchos[i] - 2 * RELLENO.horizontal
        });
        columnaX += anchos[i];
      });
      doc.save().moveTo(x, y + alto).lineTo(x + ancho, y + alto).lineWidth(0.5).strokeColor(COLOR.linea).stroke().restore();
      doc.x = x;
      doc.y = y + alto;
    };

    const titulos = columnas.map((c) => c.titulo);
    const altoEncabezado = altoFila(titulos, 'Helvetica-Bold');

    // Título de la tabla + encabezado + primera fila deben caber juntos
    const altoPrimera = filas.length ? altoFila(filas[0], 'Helvetica') : 16;
    this.#asegurarEspacio(doc, 16 + altoEncabezado + altoPrimera);

    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COLOR.titulo).text(textoPdf(titulo), x, doc.y, { width: ancho });
    doc.moveDown(0.2);

    if (filas.length === 0) {
      doc.font('Helvetica-Oblique').fontSize(tamanoTexto).fillColor(COLOR.suave).text('Sin registros', x + RELLENO.horizontal, doc.y, { width: ancho });
      doc.x = x;
      doc.moveDown(0.7);
      return;
    }

    dibujarFila(titulos, { fuente: 'Helvetica-Bold', fondo: COLOR.encabezadoTabla, colorTexto: COLOR.texto });
    filas.forEach((fila, i) => {
      // Si la fila no cabe, pasa a la página siguiente y se repiten el título y el encabezado
      if (doc.y + altoFila(fila, 'Helvetica') > this.#limite(doc)) {
        doc.addPage();
        doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COLOR.titulo).text(textoPdf(`${titulo} (continuación)`), x, doc.y, { width: ancho });
        doc.moveDown(0.2);
        dibujarFila(titulos, { fuente: 'Helvetica-Bold', fondo: COLOR.encabezadoTabla, colorTexto: COLOR.texto });
      }
      dibujarFila(fila, { fuente: 'Helvetica', fondo: i % 2 === 1 ? COLOR.filaAlterna : null, colorTexto: COLOR.texto });
    });
    doc.moveDown(0.7);
  }

  // "Página X de Y" en todas las páginas, escrito al final cuando ya se conoce el total
  #piesDePagina(doc) {
    const { start, count } = doc.bufferedPageRange();
    for (let i = 0; i < count; i += 1) {
      doc.switchToPage(start + i);
      const margenInferior = doc.page.margins.bottom;
      doc.page.margins.bottom = 0; // permite escribir debajo del margen sin crear páginas
      const x = doc.page.margins.left;
      const ancho = this.#ancho(doc);
      const y = doc.page.height - 38;

      doc.save().moveTo(x, y - 8).lineTo(x + ancho, y - 8).lineWidth(0.5).strokeColor(COLOR.linea).stroke().restore();
      doc.font('Helvetica').fontSize(8.5).fillColor(COLOR.suave);
      doc.text(textoPdf('Gestión de Personal · Reporte de personas'), x, y, { width: ancho / 2, align: 'left', lineBreak: false });
      doc.text(`Página ${i + 1} de ${count}`, x + ancho / 2, y, { width: ancho / 2, align: 'right', lineBreak: false });

      doc.page.margins.bottom = margenInferior;
    }
  }
}

module.exports = ReportePersonasPdf;
