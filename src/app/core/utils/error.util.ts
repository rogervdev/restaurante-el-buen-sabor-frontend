/**
 * Normaliza los errores del backend (`ErrorResponseDTO`:
 * `{ timestamp, status, error, message, details }`) a un mensaje legible
 * para el usuario.
 *
 * Prioridad:
 * 1. Errores de validación (`details`) concatenados con " · ".
 * 2. Mensaje general del backend (`message`).
 * 3. Error de red / servidor no disponible (`status === 0`).
 * 4. Texto de respaldo (`fallback`).
 */
export function obtenerMensajeError(err: any, fallback = 'Ocurrió un error inesperado'): string {
  const details = err?.error?.details;

  if (details && typeof details === 'object' && !Array.isArray(details)) {
    const mensajes = Object.values(details)
      .filter((valor): valor is string => typeof valor === 'string' && valor.trim().length > 0)
      .map(valor => valor.trim());

    if (mensajes.length > 0) {
      return mensajes.join(' · ');
    }
  }

  const message = err?.error?.message;
  if (typeof message === 'string' && message.trim().length > 0) {
    return message.trim();
  }

  if (err?.status === 0) {
    return 'No se pudo conectar con el servidor';
  }

  return fallback;
}
