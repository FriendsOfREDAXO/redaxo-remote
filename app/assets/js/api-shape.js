/**
 * Every list endpoint returns either a bare array or {data, meta}
 * (ListHelper::paginateArray on the API side). Every page module normalizes
 * through this instead of re-deriving the same two-line check.
 */
export function unwrapList(payload) {
  if (Array.isArray(payload)) return { data: payload, meta: {} };
  if (payload && Array.isArray(payload.data)) return { data: payload.data, meta: payload.meta || {} };
  return { data: [], meta: {} };
}
