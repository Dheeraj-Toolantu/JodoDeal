import { ChevronRight, MapPin, Radio, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cx, relativeTime } from '@/lib/format.js';
import StoryAvatar from './StoryAvatar.jsx';
import { themeOf, timeOfDay } from './travelUtils.js';

const SLIDE_MS = 5000;

/**
 * Full-screen, WhatsApp-style viewer for live trips. Each stop of a live trip is one slide;
 * slides auto-advance, tapping the left/right half goes back/forward, holding pauses, and the
 * viewer moves on to the next traveller's live trip at the end.
 */
export default function StoryViewer({ trips, startIndex = 0, onClose, onSeen }) {
  const navigate = useNavigate();
  const [ti, setTi] = useState(startIndex);
  const [si, setSi] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const trip = trips[ti];
  const stops = trip?.stops || [];
  const stop = stops[si];

  const next = useCallback(() => {
    setProgress(0);
    if (si < stops.length - 1) setSi(si + 1);
    else if (ti < trips.length - 1) {
      setTi(ti + 1);
      setSi(0);
    } else onClose();
  }, [si, ti, stops.length, trips.length, onClose]);

  const prev = useCallback(() => {
    setProgress(0);
    if (si > 0) setSi(si - 1);
    else if (ti > 0) {
      setTi(ti - 1);
      setSi(0);
    }
  }, [si, ti]);

  useEffect(() => {
    if (trip && si === stops.length - 1) onSeen?.(trip);
  }, [trip, si, stops.length, onSeen]);

  // A long press only pauses; a quick tap moves between slides.
  const pressedAt = useRef(0);
  const tap = (fn) => {
    if (!pressedAt.current || Date.now() - pressedAt.current < 300) fn();
    pressedAt.current = 0;
  };

  const last = useRef(null);
  useEffect(() => {
    if (paused) return undefined;
    last.current = performance.now();
    let raf;
    const tick = (t) => {
      const dt = t - last.current;
      last.current = t;
      setProgress((p) => {
        const np = p + dt / SLIDE_MS;
        return np >= 1 ? 1 : np;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, ti, si]);

  useEffect(() => {
    if (progress >= 1) next();
  }, [progress, next]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [next, prev, onClose]);

  if (!trip || !stop) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950" role="dialog" aria-modal="true" aria-label={`${trip.userName}'s live trip`}>
      <div className={cx('relative flex h-full w-full max-w-md flex-col overflow-hidden bg-gradient-to-br text-white sm:h-[92vh] sm:rounded-3xl', themeOf(trip))}>
        {/* progress bars */}
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3">
          {stops.map((s, i) => (
            <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
              <span className="block h-full rounded-full bg-white" style={{ width: `${i < si ? 100 : i === si ? progress * 100 : 0}%` }} />
            </span>
          ))}
        </div>
        {/* header */}
        <div className="absolute inset-x-0 top-5 z-20 flex items-center gap-3 px-3">
          <StoryAvatar name={trip.userName} ring="none" size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{trip.userName}</p>
            <p className="truncate text-xs text-white/80">
              {trip.title} · {relativeTime(stop.at)}
            </p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
            <Radio className="h-3 w-3 animate-pulse" /> Live
          </span>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-white/15" aria-label="Close stories">
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* slide */}
        <div
          className="relative flex flex-1 select-none flex-col items-center justify-center px-8 text-center"
          onPointerDown={() => {
            pressedAt.current = Date.now();
            setPaused(true);
          }}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          <div className="pointer-events-none absolute -right-20 -top-10 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-black/10 blur-2xl" />
          <span className="text-[88px] leading-none drop-shadow-lg" aria-hidden>{stop.emoji}</span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-white/75">
            Stop {si + 1} of {stops.length} · {timeOfDay(stop.at)}
          </p>
          <h2 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold">
            <MapPin className="h-6 w-6" /> {stop.place}
          </h2>
          {stop.note && <p className="mt-3 max-w-xs text-lg font-medium text-white/90">{stop.note}</p>}
          <p className="mt-8 rounded-full bg-black/20 px-4 py-1.5 text-xs font-semibold backdrop-blur">
            {trip.from} → {trip.to}
          </p>
          <button className="absolute inset-y-0 left-0 w-1/3" onClick={() => tap(prev)} aria-label="Previous" />
          <button className="absolute inset-y-0 right-0 w-2/3" onClick={() => tap(next)} aria-label="Next" />
        </div>

        <div className="relative z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => {
              onClose();
              navigate(`/travel/${trip.id}`);
            }}
            className="flex w-full items-center justify-center gap-1 rounded-2xl bg-white/20 py-3 text-sm font-bold backdrop-blur hover:bg-white/30"
          >
            View journey so far <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
