import { Clock, MapPin, Plane, Plus, Route as RouteIcon } from 'lucide-react';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { Button, EmptyState, Field, Input, Modal, Skeleton } from '@/components/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { cx, relativeTime } from '@/lib/format.js';
import { call, errorMessage } from '@/services/api.js';
import StoryViewer from './StoryViewer.jsx';
import StoryAvatar from './StoryAvatar.jsx';
import { durationLabel, themeOf, useTrips } from './travelUtils.js';

const SEEN_KEY = 'jd-seen-stories';
const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
  } catch {
    return {};
  }
};

/** A story counts as seen once its latest stop has been viewed (new stops make it unseen again). */
const lastStopId = (t) => t.stops?.[t.stops.length - 1]?.id;

export function StartTripModal({ open, onClose }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', from: '', to: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { tripId } = await call('startTrip', form);
      toast.success('Your trip is live! Friends can follow it in stories.');
      onClose();
      navigate(`/travel/${tripId}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Start a live trip" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Trip name" required>
          <Input value={form.title} onChange={set('title')} placeholder="e.g. Monsoon ride to Lonavala" maxLength={80} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" required>
            <Input value={form.from} onChange={set('from')} placeholder="Pune" maxLength={60} required />
          </Field>
          <Field label="To" required>
            <Input value={form.to} onChange={set('to')} placeholder="Lonavala" maxLength={60} required />
          </Field>
        </div>
        <p className="text-xs text-ink-500">Your trip shows as a live story until you end it. Then it's posted to the travel feed with every stop in order.</p>
        <Button type="submit" className="w-full" loading={busy} icon={Plane}>
          Go live
        </Button>
      </form>
    </Modal>
  );
}

function StoriesRow({ live, myLive, onOpen, onStart, seen, myName }) {
  const others = live.filter((t) => t.id !== myLive?.id);
  return (
    <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <button onClick={() => (myLive ? onOpen(myLive) : onStart())} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
        <span className="relative">
          <StoryAvatar name={myName} ring={myLive ? 'live' : 'none'} size="lg" />
          {!myLive && (
            <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white ring-2 ring-white">
              <Plus className="h-4 w-4" />
            </span>
          )}
        </span>
        <span className="w-full truncate text-center text-xs font-semibold text-ink-700">{myLive ? 'Your trip' : 'Go live'}</span>
      </button>
      {others.map((t) => (
        <button key={t.id} onClick={() => onOpen(t)} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5" aria-label={`View ${t.userName}'s live trip`}>
          <span className="relative">
            <StoryAvatar name={t.userName} ring={seen[t.id] === lastStopId(t) ? 'seen' : 'live'} size="lg" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-rose-600 px-1.5 text-[9px] font-extrabold uppercase leading-4 tracking-wider text-white ring-2 ring-white">Live</span>
          </span>
          <span className="w-full truncate text-center text-xs font-semibold text-ink-700">{t.userName.split(' ')[0]}</span>
        </button>
      ))}
    </div>
  );
}

function TripPost({ trip }) {
  const stops = trip.stops || [];
  const middle = stops.slice(1, -1);
  return (
    <Link to={`/travel/${trip.id}`} className="block overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-ink-100 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-center gap-3 px-4 py-3">
        <StoryAvatar name={trip.userName} ring="none" size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink-900">{trip.userName}</p>
          <p className="text-xs text-ink-400">Completed a trip · {relativeTime(trip.endedAt)}</p>
        </div>
      </div>
      <div className={cx('relative overflow-hidden bg-gradient-to-br px-5 py-6 text-white', themeOf(trip))}>
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-xl" />
        <p className="font-display text-2xl font-extrabold leading-tight">{trip.title}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white/90">
          <MapPin className="h-4 w-4" /> {trip.from} → {trip.to}
        </p>
        <div className="mt-5 flex items-center">
          {stops.map((s, i) => (
            <span key={s.id} className="flex flex-1 items-center last:flex-none">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/25 text-base backdrop-blur" title={s.place}>
                {s.emoji}
              </span>
              {i < stops.length - 1 && <span className="h-0.5 flex-1 bg-white/40" />}
            </span>
          ))}
        </div>
      </div>
      <div className="px-4 py-3">
        {trip.summary && <p className="text-sm text-ink-700">{trip.summary}</p>}
        {middle.length > 0 && (
          <p className="mt-1 line-clamp-1 text-xs text-ink-500">
            via {middle.map((s) => s.place).join(' · ')}
          </p>
        )}
        <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-ink-500">
          <span className="flex items-center gap-1">
            <RouteIcon className="h-3.5 w-3.5" /> {stops.length} stops
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {durationLabel(trip.startedAt, trip.endedAt)}
          </span>
          <span className="ml-auto text-brand-600">View journey →</span>
        </div>
      </div>
    </Link>
  );
}

export default function TravelFeed() {
  const { user, profile } = useAuth();
  const { live, ended, loading } = useTrips();
  const [viewer, setViewer] = useState(null);
  const [starting, setStarting] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const myLive = live.find((t) => t.uid === user.uid);

  // Own story first, then unseen stories, then seen ones — like a status list.
  const ordered = [...live].sort((a, b) => {
    const rank = (t) => (t.uid === user.uid ? 0 : seen[t.id] === lastStopId(t) ? 2 : 1);
    return rank(a) - rank(b);
  });

  const markSeen = useCallback((t) => {
    setSeen((s) => {
      if (s[t.id] === lastStopId(t)) return s;
      const nextSeen = { ...s, [t.id]: lastStopId(t) };
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(nextSeen));
      } catch {
        /* ignore */
      }
      return nextSeen;
    });
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900">Travel feed</h1>
          <p className="text-sm text-ink-500">Follow live trips and relive finished journeys.</p>
        </div>
        {myLive ? (
          <Button to={`/travel/${myLive.id}`} size="sm" variant="secondary" icon={RouteIcon}>
            My live trip
          </Button>
        ) : (
          <Button size="sm" icon={Plane} onClick={() => setStarting(true)}>
            Start trip
          </Button>
        )}
      </div>

      <section aria-label="Live trips" className="mb-6 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink-100">
        <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> Live now
        </p>
        {loading ? <Skeleton className="h-20" /> : <StoriesRow myName={profile?.displayName || 'You'} live={ordered} myLive={myLive} seen={seen} onStart={() => setStarting(true)} onOpen={(t) => setViewer({ trips: ordered, index: ordered.indexOf(t) })} />}
      </section>

      <section aria-label="Finished trips" className="space-y-5">
        {loading && [0, 1].map((i) => <Skeleton key={i} className="h-72 rounded-3xl" />)}
        {!loading && ended.length === 0 && <EmptyState icon={Plane} title="No journeys yet" description="When a live trip ends it's posted here with every stop in order." />}
        {ended.map((t) => (
          <TripPost key={t.id} trip={t} />
        ))}
      </section>

      {viewer && <StoryViewer trips={viewer.trips} startIndex={viewer.index} onClose={() => setViewer(null)} onSeen={markSeen} />}
      <StartTripModal open={starting} onClose={() => setStarting(false)} />
    </div>
  );
}
