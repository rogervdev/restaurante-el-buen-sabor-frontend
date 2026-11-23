const UNIDADES = [
  'CERO', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE',
  'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE',
  'DIECIOCHO', 'DIECINUEVE', 'VEINTE'
];

const DECENAS = [
  '', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA',
  'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'
];

const CENTENAS = [
  '', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS',
  'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'
];

function decenasALetras(numero: number): string {
  if (numero <= 20) {
    return UNIDADES[numero];
  }
  if (numero < 30) {
    return `VEINTI${UNIDADES[numero - 20].toLowerCase()}`.toUpperCase();
  }
  const decena = Math.floor(numero / 10);
  const unidad = numero % 10;
  return unidad === 0 ? DECENAS[decena] : `${DECENAS[decena]} Y ${UNIDADES[unidad]}`;
}

function centenasALetras(numero: number): string {
  if (numero === 0) {
    return '';
  }
  if (numero === 100) {
    return 'CIEN';
  }
  const centena = Math.floor(numero / 100);
  const resto = numero % 100;
  const prefijo = CENTENAS[centena];
  const sufijo = resto > 0 ? decenasALetras(resto) : '';
  return [prefijo, sufijo].filter(Boolean).join(' ').trim();
}

function seccionALetras(numero: number): string {
  if (numero === 0) {
    return '';
  }
  if (numero < 1000) {
    return centenasALetras(numero);
  }
  const miles = Math.floor(numero / 1000);
  const resto = numero % 1000;
  const prefijo = miles === 1 ? 'MIL' : `${centenasALetras(miles)} MIL`;
  const sufijo = resto > 0 ? centenasALetras(resto) : '';
  return [prefijo, sufijo].filter(Boolean).join(' ').trim();
}

function enteroALetras(numero: number): string {
  if (numero === 0) {
    return 'CERO';
  }

  const millones = Math.floor(numero / 1_000_000);
  const miles = Math.floor((numero % 1_000_000) / 1000);
  const resto = numero % 1000;
  const partes: string[] = [];

  if (millones > 0) {
    partes.push(millones === 1 ? 'UN MILLÓN' : `${seccionALetras(millones)} MILLONES`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? 'MIL' : `${centenasALetras(miles)} MIL`);
  }
  if (resto > 0) {
    partes.push(centenasALetras(resto));
  }

  return partes.filter(Boolean).join(' ').trim();
}

/**
 * Convierte un monto a letras con el formato peruano de comprobantes:
 * "VEINTICUATRO con 00/100 SOLES".
 */
export function numeroALetras(monto: number): string {
  const valor = Number.isFinite(monto) ? Math.max(0, monto) : 0;
  let entero = Math.floor(valor);
  let centimos = Math.round((valor - entero) * 100);

  if (centimos === 100) {
    entero += 1;
    centimos = 0;
  }

  const letras = enteroALetras(entero);
  const centimosTexto = String(centimos).padStart(2, '0');
  return `${letras} con ${centimosTexto}/100 SOLES`;
}
