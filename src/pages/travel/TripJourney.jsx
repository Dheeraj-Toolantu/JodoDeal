import { ArrowLeft, Clock, Flag, MapPin, Plus, Radio, Route as RouteIcon } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { Button, EmptyState, Field, Input, Modal, PageLoader, Textarea } from '@/components/ui.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDoc, useNow } from '@/hooks/useData.js';
import { cx, relativeTime } from '@/lib/format.js';
import { call, errorMessage } from '@/services/api.js';
import StoryAvatar from './StoryAvatar.jsx';
import { dayLabel, durationLabel, themeOf, timeOfDay } from './travelUtils.js';

const EMOJIS = ['📍', '☕', '🍛', '🏖️', '🏔️', '🌅', '🛕', '🏰', '🌊', '🚗', '🚆', '📸'];

function AddStop({ trip }) {
  const [form, setForm] = useState({ place: '', note: '', emoji: '📍' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await call('addTripStop', { tripId: trip.id, ...form });
      setForm({ place: '', note: '', emoji: '📍' });
      toast.success('Stop added to your story');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink-100">
      <p className="mb-3 font-display font-bold">Add where you are now</p>
      <div className="no-scrollbar -mx-1 mb-3 flex gap-1 overflow-x-auto px-1">
        {EMOJIS.map((em) => (
          <button
            type="button"
            key={em}
            onClick={() => setForm((f) => ({ ...f, emoji: em }))}
            className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg', form.emoji === em ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-ink-50 hover:bg-ink-100')}
            aria-label={`Use ${em}`}
          >
            {em}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        <Input icon={MapPin} value={form.place} onChange={(e) => setForm((f) => ({ ...f, place: e.target.value }))} placeholder="Place, e.g. Khandala viewpoint" maxLength={80} required />
        <Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="What's happening? (optional)" maxLength={280} />
        <Button type="submit" icon={Plus} loading={busy} className="w-full">
          Add stop
        </Button>
      </div>
    </form>
  );
}

function EndTrip({ trip }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const [busy, setBusy] = useState(false);
  const end = async () => {
    setBusy(true);
    try {
      await call('endTrip', { tripId: trip.id, summary });
      toast.success('Trip ended and posted to the travel feed 🎉');
      setOpen(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button variant="secondary" icon={Flag} className="w-full" onClick={() => setOpen(true)}>
        End trip & post to feed
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="End this trip?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Keep going</Button>
            <Button icon={Flag} loading={busy} onClick={end}>End & post</Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-ink-600">
          Your live story stops and the whole journey — {trip.stops.length} stops from {trip.from} to {trip.to} — is posted to the travel feed.
        </p>
        <Field label="Caption (optional)">
          <Textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={500} placeholder="How was the trip?" />
        </Field>
      </Modal>
    </>
  );
}

export default function TripJourney() {
  const { tripId } = useParams();
  const { user } = useAuth();
  const { data: trip, loading } = useDoc(`trips/${tripId}`);
  useNow(60000); // keep "x min ago" and live duration fresh

  if (loading) return <PageLoader />;
  if (!trip) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <EmptyState icon={RouteIcon} title="Trip not found" description="It may have been removed." action={<Button to="/travel">Back to travel feed</Button>} />
      </div>
    );
  }

  const isLive = trip.status === 'LIVE';
  const mine = trip.uid === user.uid;
  const stops = trip.stops || [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <Link to="/travel" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Travel feed
      </Link>

      <header className={cx('relative overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-lift', themeOf(trip))}>
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-xl" />
        <div className="flex items-center gap-3">
          <StoryAvatar name={trip.userName} ring={isLive ? 'live' : 'none'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{trip.userName}</p>
            <p className="text-xs text-white/80">{isLive ? `Started ${relativeTime(trip.startedAt)}` : `Completed ${relativeTime(trip.endedAt)}`}</p>
          </div>
          {isLive && (
            <span className="flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              <Radio className="h-3 w-3 animate-pulse" /> Live
            </span>
          )}
        </div>
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">{trip.title}</h1>
        <p className="mt-1 flex items-center gap-1.5 font-semibold text-white/90">
          <MapPin className="h-4 w-4" /> {trip.from} → {trip.to}
        </p>
        <div className="mt-4 flex gap-2 text-xs font-bold">
          <span className="flex items-center gap-1 rounded-full bg-black/20 px-3 py-1 backdrop-blur">
            <RouteIcon className="h-3.5 w-3.5" /> {stops.length} stops
          </span>
          <span className="flex items-center gap-1 rounded-full bg-black/20 px-3 py-1 backdrop-blur">
            <Clock className="h-3.5 w-3.5" /> {durationLabel(trip.startedAt, trip.endedAt || new Date())}
            {isLive && ' so far'}
          </span>
        </div>
        {trip.summary && <p className="mt-4 text-sm font-medium text-white/95">“{trip.summary}”</p>}
      </header>

      <h2 className="mb-1 mt-8 font-display text-lg font-bold">The journey, stop by stop</h2>
      <p className="mb-5 text-sm text-ink-500">In the order {mine ? 'you' : trip.userName.split(' ')[0]} reached them.</p>

      <ol className="relative">
        {stops.map((s, i) => {
          const prev = stops[i - 1];
          const newDay = !prev || dayLabel(prev.at) !== dayLabel(s.at);
          const isFirst = i === 0;
          const isLast = i === stops.length - 1;
          return (
            <li key={s.id} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && <span className="absolute left-[21px] top-11 h-[calc(100%-2.5rem)] w-0.5 bg-gradient-to-b from-brand-300 to-ink-100" aria-hidden />}
              <span
                className={cx(
                  'relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ring-4 ring-white',
                  isFirst || (isLast && !isLive) ? 'bg-brand-gradient shadow-glow' : 'bg-white shadow-soft ring-ink-50',
                )}
              >
                {s.emoji}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                {prev && <p className="mb-1 text-[11px] font-semibold text-ink-400">+ {durationLabel(prev.at, s.at)} later</p>}
                <div className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-ink-100">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display font-bold text-ink-900">
                      <span className="mr-1.5 text-brand-500">{i + 1}.</span>
                      {s.place}
                    </p>
                    <p className="shrink-0 text-right text-xs font-semibold text-ink-400">
                      {timeOfDay(s.at)}
                      {newDay && <span className="block font-normal">{dayLabel(s.at)}</span>}
                    </p>
                  </div>
                  {s.note && <p className="mt-1 text-sm text-ink-600">{s.note}</p>}
                  {isFirst && <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-brand-600">Start</p>}
                  {isLast && !isLive && <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-brand-600">Destination</p>}
                  {isLast && isLive && <p className="mt-2 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-rose-600"><Radio className="h-3 w-3 animate-pulse" /> Latest update</p>}
                </div>
              </div>
            </li>
          );
        })}
        {isLive && (
          <li className="relative flex gap-4 pt-6">
            <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-ink-200 bg-ink-50 text-lg">🏁</span>
            <p className="pt-2.5 text-sm font-semibold text-ink-400">Heading to {trip.to}…</p>
          </li>
        )}
      </ol>

      {isLive && mine && (
        <div className="mt-8 space-y-3">
          <AddStop trip={trip} />
          <EndTrip trip={trip} />
        </div>
      )}
    </div>
  );
}
