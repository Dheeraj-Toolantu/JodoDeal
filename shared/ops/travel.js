/**
 * Travel journeys: a member starts a trip (shown as a live "story"), adds stops as they go,
 * and when the trip ends it is published to the travel feed as one post whose stops can be
 * replayed in order.
 *
 * Data model — trips/{tripId}:
 *   { id, uid, userName, userCity, title, from, to, status: 'LIVE' | 'ENDED', theme,
 *     stops: [{ id, at, place, note, emoji }], summary, startedAt, endedAt, updatedAt }
 */
import { fail, loadActor, nowISO, requireAuth, sanitizeText } from './core.js';

export const TRIP_STATUS = { LIVE: 'LIVE', ENDED: 'ENDED' };
export const TRIP_THEMES = ['sunset', 'ocean', 'forest', 'desert', 'berry', 'sky'];
const MAX_STOPS = 60;

function stopEntry(store, { place, note, emoji }, now) {
  const p = sanitizeText(place, 80);
  if (!p) fail('invalid-argument', 'Please add the place you are at.');
  return { id: store.newId('stp'), at: nowISO(now), place: p, note: sanitizeText(note, 280), emoji: sanitizeText(emoji, 4) || '📍' };
}

async function loadOwnTrip(tx, ctx, tripId) {
  const trip = tripId ? await tx.get(`trips/${tripId}`) : null;
  if (!trip) fail('not-found', 'Trip not found.');
  if (trip.uid !== ctx.uid) fail('permission-denied', 'Only the traveller can update this trip.');
  if (trip.status !== TRIP_STATUS.LIVE) fail('failed-precondition', 'This trip has already ended.');
  return trip;
}

/** Starts a live trip. A member can have only one live trip at a time. */
export async function startTrip(ctx, data, store, env = {}) {
  requireAuth(ctx);
  const title = sanitizeText(data?.title, 80);
  const from = sanitizeText(data?.from, 60);
  const to = sanitizeText(data?.to, 60);
  if (!title) fail('invalid-argument', 'Give your trip a name.');
  if (!from || !to) fail('invalid-argument', 'Add where the trip starts and where it is headed.');
  const theme = TRIP_THEMES.includes(data?.theme) ? data.theme : TRIP_THEMES[Math.floor(Math.random() * TRIP_THEMES.length)];
  return store.runTransaction(async (tx) => {
    const user = await loadActor(tx, ctx);
    const live = await tx.query('trips', [['uid', '==', ctx.uid], ['status', '==', TRIP_STATUS.LIVE]], { limit: 1 });
    if (live.length) fail('failed-precondition', 'You already have a live trip. End it before starting a new one.');
    const id = store.newId('trp');
    const at = nowISO(env.now);
    const trip = {
      id,
      uid: ctx.uid,
      userName: user.displayName || 'Traveller',
      userCity: user.city || null,
      title,
      from,
      to,
      theme,
      status: TRIP_STATUS.LIVE,
      stops: [stopEntry(store, { place: from, note: data?.note || 'Trip started', emoji: '🚀' }, env.now)],
      summary: '',
      startedAt: at,
      endedAt: null,
      updatedAt: at,
    };
    tx.set(`trips/${id}`, trip);
    return { tripId: id };
  });
}

/** Adds a stop to the caller's live trip. */
export async function addTripStop(ctx, data, store, env = {}) {
  requireAuth(ctx);
  return store.runTransaction(async (tx) => {
    const trip = await loadOwnTrip(tx, ctx, data?.tripId);
    if ((trip.stops || []).length >= MAX_STOPS) fail('resource-exhausted', `A trip can have up to ${MAX_STOPS} stops.`);
    const stop = stopEntry(store, data || {}, env.now);
    tx.update(`trips/${trip.id}`, { stops: [...(trip.stops || []), stop], updatedAt: stop.at });
    return { stopId: stop.id };
  });
}

/** Ends the caller's live trip and publishes it to the travel feed. */
export async function endTrip(ctx, data, store, env = {}) {
  requireAuth(ctx);
  return store.runTransaction(async (tx) => {
    const trip = await loadOwnTrip(tx, ctx, data?.tripId);
    const at = nowISO(env.now);
    const stops = [...(trip.stops || [])];
    const last = stops[stops.length - 1];
    if (!last || last.place !== trip.to) stops.push(stopEntry(store, { place: trip.to, note: 'Reached destination', emoji: '🏁' }, env.now));
    tx.update(`trips/${trip.id}`, { status: TRIP_STATUS.ENDED, stops, summary: sanitizeText(data?.summary, 500), endedAt: at, updatedAt: at });
    return { tripId: trip.id };
  });
}
