import { useQuery } from '@/hooks/useData.js';

/** Background gradient per trip theme (set when the trip starts). */
export const THEMES = {
  sunset: 'from-orange-400 via-rose-500 to-fuchsia-600',
  ocean: 'from-sky-400 via-cyan-500 to-blue-700',
  forest: 'from-lime-400 via-emerald-500 to-teal-700',
  desert: 'from-amber-300 via-orange-500 to-red-600',
  berry: 'from-pink-400 via-rose-500 to-purple-700',
  sky: 'from-indigo-400 via-violet-500 to-purple-800',
};

export const themeOf = (trip) => THEMES[trip?.theme] || THEMES.sunset;

/** All trips, newest activity first; split into live stories and finished feed posts. */
export function useTrips(enabled = true) {
  const { data, loading } = useQuery('trips', [], { orderBy: ['updatedAt', 'desc'], limit: 80 }, enabled);
  return {
    loading,
    live: data.filter((t) => t.status === 'LIVE'),
    ended: data.filter((t) => t.status === 'ENDED').sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1)),
  };
}

export function durationLabel(from, to = new Date()) {
  const mins = Math.max(0, Math.round((new Date(to) - new Date(from)) / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ${mins % 60 ? `${mins % 60}m` : ''}`.trim();
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24 ? `${h % 24}h` : ''}`.trim();
}

export const timeOfDay = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const dayLabel = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
