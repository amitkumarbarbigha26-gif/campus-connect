const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://campus-connect-2-ljqi.onrender.com').replace(/\/$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    });
  } catch {
    throw new Error('Could not reach the event service. Check the connection and try again.');
  }

  const raw = await response.text();
  let payload = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = raw; }
  if (!response.ok) {
    const message = typeof payload === 'object' && payload
      ? payload.error || payload.message || payload.detail
      : payload;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return payload;
}

export const api = {
  base: API_BASE,
  events: () => request('/api/events'),
  event: (id) => request(`/api/events/${encodeURIComponent(id)}`),
  registrations: (userId) => request(`/api/me/registrations${userId ? `?user_id=${encodeURIComponent(userId)}` : ''}`),
  register: (userId, eventId) => request('/api/registrations', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, event_id: eventId }),
  }),
  attendees: (eventId, organizerId) => request(`/api/events/${encodeURIComponent(eventId)}/registrations${organizerId ? `?organizer_id=${encodeURIComponent(organizerId)}` : ''}`),
};

export function unwrapList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) if (Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function normalizeEvent(value) {
  const item = value?.event || value?.data || value || {};
  return {
    ...item,
    id: item.id ?? item.event_id ?? item.uuid ?? item.eventId,
    title: item.title ?? item.name ?? item.event_name ?? 'Campus gathering',
    description: item.description ?? item.details ?? item.summary ?? '',
    category: item.category ?? item.type ?? item.event_type ?? item.tag ?? 'Campus life',
    status: item.status ?? 'open',
    venue: item.venue ?? item.location ?? item.place ?? 'Campus location',
    date: item.date ?? item.starts_at ?? item.start_at ?? item.event_date ?? item.datetime ?? item.start_time ?? '',
    capacity: item.capacity ?? item.max_attendees ?? item.seats ?? null,
    organizerId: item.organizer_id ?? item.organizerId ?? item.owner_id ?? '',
  };
}

export function normalizeRegistration(value) {
  const item = value?.registration || value?.event || value || {};
  const related = item.event || item.events || {};
  return {
    ...item,
    id: item.id ?? item.registration_id ?? item.uuid,
    eventId: item.event_id ?? item.eventId ?? related.id ?? related.event_id,
    title: item.title ?? item.event_title ?? related.title ?? related.name ?? 'Registered event',
    date: item.date ?? item.starts_at ?? item.event_date ?? related.date ?? related.starts_at ?? '',
    venue: item.venue ?? item.location ?? related.venue ?? related.location ?? '',
  };
}

export function idOf(value) {
  return value?.id ?? value?.event_id ?? value?.eventId ?? value?.uuid ?? '';
}
