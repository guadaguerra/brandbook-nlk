/**
 * Tamaño del `uid` público generado por `nanoid()`.
 *
 * 12 chars × alfabeto URL-safe (64 chars) ≈ 72 bits de entropía.
 * Probabilidad de colisión: ~1 cada 3e10 IDs (calculator: zelark.github.io/nano-id-cc).
 * Suficiente para v1; subible sin migración (los uids existentes siguen válidos).
 *
 * Cambiar este número es retrocompatible: nuevos documentos usan el size nuevo,
 * los viejos siguen siendo lookup-able sin alteración.
 */
export const NANOID_SIZE = 12;
