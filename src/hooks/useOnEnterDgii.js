import { useEffect, useRef } from "react";

/**
 * Ejecuta `callback` UNA SOLA VEZ cuando el componente se monta.
 * - Evita doble disparo en React 18 StrictMode (dev).
 * - Evita llamar si no hay permiso.
 */
export function useOnEnterDgii(callback, { enabled = true } = {}) {
  const calledRef = useRef(false);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return;
    if (calledRef.current) return;
    calledRef.current = true;

    (async () => {
      try {
        await callbackRef.current();
      } catch (e) {
        console.warn("[on-enter DGII] error:", e);
      }
    })();
  }, [enabled]);
}