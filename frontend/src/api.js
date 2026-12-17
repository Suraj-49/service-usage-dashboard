async function getJson(path) {
  const response = await fetch(path);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}

export const getMetadata = () => getJson('/api/metadata');

function toQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const getUsage = (filters) => getJson(`/api/usage${toQuery(filters)}`);
export const getSummary = (filters) => getJson(`/api/usage/summary${toQuery(filters)}`);
