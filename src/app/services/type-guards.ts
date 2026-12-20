/**
 * Replacement for Node's deprecated `util.isNullOrUndefined` removed by webpack 5.
 * :param value: Value to check.
 */
export function isNullOrUndefined(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}
