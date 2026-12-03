import { useCallback, useEffect, useState } from 'react';

/**
 * Ejecuta `cargar` (una función que devuelve una promesa) al montar y cada vez
 * que se llama a recargar(). `cargar` debe ser estable (función de módulo o useCallback).
 * Devuelve { datos, cargando, error, status, recargar, setDatos }.
 */
export function useCargaApi(cargar) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: '', status: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let activo = true;
    cargar()
      .then((datos) => {
        if (activo) setEstado({ datos, cargando: false, error: '', status: null });
      })
      .catch((err) => {
        if (activo) {
          setEstado((previo) => ({ ...previo, cargando: false, error: err.message, status: err.status ?? null }));
        }
      });
    return () => {
      activo = false;
    };
  }, [cargar, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  const setDatos = useCallback(
    (actualizar) =>
      setEstado((previo) => ({
        ...previo,
        datos: typeof actualizar === 'function' ? actualizar(previo.datos) : actualizar,
      })),
    []
  );

  return { ...estado, recargar, setDatos };
}
