// Servicio de consulta de DNI Perú mediante ApiPeru.dev (RENIEC)
const APIPERU_ENDPOINT = 'https://apiperu.dev/api/dni';
const APIPERU_FALLBACK_TOKEN =
  '66061345b259ee13aef925c4a8e780c49d301bf18c8e6f13088c83e7c282e8a3';

const getApiPeruToken = () => {
  const envToken = (import.meta?.env?.VITE_APIPERU_TOKEN || '').trim();
  return envToken || APIPERU_FALLBACK_TOKEN;
};

/**
 * Consulta un DNI peruano de 8 dígitos en ApiPeru.dev
 * y devuelve los Apellidos y Nombres listos para autocompletar formularios.
 */
export async function lookupDniPeru(rawDni) {
  const cleanDni = String(rawDni || '').replace(/\D/g, '').trim();

  if (cleanDni.length !== 8) {
    return {
      ok: false,
      error: 'Ingresa un DNI válido de 8 dígitos.'
    };
  }

  try {
    const response = await fetch(APIPERU_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getApiPeruToken()}`
      },
      body: JSON.stringify({ dni: cleanDni })
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.success || !payload?.data) {
      return {
        ok: false,
        error: payload?.message || 'No se encontraron datos para el DNI ingresado.'
      };
    }

    const d = payload.data;
    const apellidosYNombres =
      [d.apellido_paterno, d.apellido_materno, d.nombres]
        .map((part) => String(part || '').trim())
        .filter(Boolean)
        .join(' ') ||
      String(d.nombre_completo || '').replace(/,\s*/g, ' ').replace(/\s+/g, ' ').trim();

    if (!apellidosYNombres) {
      return {
        ok: false,
        error: 'El DNI no devolvió nombres registrados.'
      };
    }

    return {
      ok: true,
      dni: d.numero || cleanDni,
      fullName: apellidosYNombres,
      nombres: d.nombres || '',
      apellidoPaterno: d.apellido_paterno || '',
      apellidoMaterno: d.apellido_materno || '',
      direccion: (d.direccion_completa || d.direccion || '').trim()
    };
  } catch (err) {
    console.error('Error consultando DNI en ApiPeru.dev:', err);
    return {
      ok: false,
      error: 'No se pudo conectar con el servicio de búsqueda de DNI. Intenta nuevamente.'
    };
  }
}
