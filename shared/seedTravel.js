/**
 * Sample travel journeys for the demo: a few live trips (shown as stories) and a few
 * finished trips (posted to the travel feed). Built through the real trip operations with
 * back-dated clocks so stop times read naturally. All names and trips are fictional.
 */
import { operations } from './operations.js';

const H = 36e5;

const TRIPS = [
  // finished trips → feed posts
  {
    uid: 'demo-member-1', title: 'Ladakh bike expedition', from: 'Manali', to: 'Leh', theme: 'sky', startH: -170, summary: 'Five passes, two punctures and the clearest night sky of my life.',
    stops: [
      [6, 'Rohtang Pass', 'Snow walls on both sides of the road!', '🏔️'],
      [22, 'Jispa', 'Riverside camp, freezing night', '⛺'],
      [40, 'Baralacha La', 'Altitude headache, chai fixed it', '☕'],
      [58, 'Sarchu', 'Endless plains, zero network', '🌄'],
      [80, 'Gata Loops', '21 hairpins in one go', '🛣️'],
      [104, 'Tanglang La', 'Second highest pass on the route', '🚩'],
      [130, 'Leh Market', 'Momos and a well-earned rest', '🥟'],
    ],
    endH: 136,
  },
  {
    uid: 'demo-customer', title: 'Mahabaleshwar strawberry trail', from: 'Pune', to: 'Mahabaleshwar', theme: 'berry', startH: -60, summary: 'Quick weekend escape with the family. Strawberries with cream are a must!',
    stops: [
      [2, 'Wai', 'Breakfast stop at the Ganpati ghat', '🍳'],
      [4, 'Pasarni Ghat', 'Misty curves and monkeys', '🐒'],
      [6, 'Mapro Garden', 'Strawberry cream, obviously', '🍓'],
      [9, 'Arthur’s Seat', 'Valley view at sunset', '🌅'],
      [26, 'Venna Lake', 'Boating in the morning', '🚣'],
    ],
    endH: 30,
  },
  {
    uid: 'demo-member-5', title: 'Udaipur lakes & palaces', from: 'Ahmedabad', to: 'Udaipur', theme: 'desert', startH: -40, summary: 'City of lakes lives up to its name.',
    stops: [
      [5, 'Fateh Sagar Lake', 'Evening breeze and coffee', '🌊'],
      [18, 'City Palace', 'Mirror work everywhere', '🏰'],
      [22, 'Bagore Ki Haveli', 'Folk dance show', '💃'],
    ],
    endH: 26,
  },
  // live trips → stories
  {
    uid: 'demo-member-3', title: 'Konkan coast road trip', from: 'Pune', to: 'Goa', theme: 'ocean', startH: -7,
    stops: [
      [1, 'Tamhini Ghat', 'Waterfalls every few minutes 💦', '🌧️'],
      [3, 'Mangaon', 'Misal pav break', '🍛'],
      [6, 'Dapoli Beach', 'Sunset on the Konkan coast', '🏖️'],
    ],
  },
  {
    uid: 'demo-member-6', title: 'Hampi weekend', from: 'Bengaluru', to: 'Hampi', theme: 'sunset', startH: -4,
    stops: [
      [1.5, 'Chitradurga Fort', 'Seven rings of walls!', '🏯'],
      [3.5, 'Hosapete', 'Almost there, filter coffee', '☕'],
    ],
  },
  {
    uid: 'demo-member-8', title: 'Coorg coffee estates', from: 'Mysuru', to: 'Madikeri', theme: 'forest', startH: -2,
    stops: [[1.2, 'Bylakuppe', 'Golden Temple — so peaceful', '🛕']],
  },
  {
    uid: 'demo-member-10', title: 'Rishikesh rafting', from: 'Delhi', to: 'Rishikesh', theme: 'sky', startH: -1,
    stops: [[0.6, 'Meerut Expressway', 'Road trip playlist on', '🎶']],
  },
];

export async function seedTravel(store, { now = new Date() } = {}) {
  const at = (h) => ({ now: new Date(now.getTime() + h * H) });
  for (const t of TRIPS) {
    const ctx = { uid: t.uid };
    const { tripId } = await operations.startTrip(ctx, { title: t.title, from: t.from, to: t.to, theme: t.theme }, store, at(t.startH));
    for (const [h, place, note, emoji] of t.stops) {
      await operations.addTripStop(ctx, { tripId, place, note, emoji }, store, at(t.startH + h));
    }
    if (t.endH) await operations.endTrip(ctx, { tripId, summary: t.summary }, store, at(t.startH + t.endH));
  }
  await store.runTransaction(async (tx) => tx.set('meta/travelSeed', { id: 'travelSeed', seededAt: now.toISOString(), version: 1 }));
}
