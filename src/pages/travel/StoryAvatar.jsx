import { cx } from '@/lib/format.js';

/** Round avatar with a WhatsApp-style status ring (gradient when there is an unseen live story). */
export default function StoryAvatar({ name = '?', ring = 'live', size = 'md', className }) {
  const sz = size === 'lg' ? 'h-16 w-16 text-xl' : size === 'sm' ? 'h-9 w-9 text-sm' : 'h-12 w-12 text-base';
  const ringCls = ring === 'live' ? 'bg-gradient-to-tr from-amber-400 via-brand-500 to-fuchsia-600' : ring === 'seen' ? 'bg-ink-200' : 'bg-transparent';
  return (
    <span className={cx('inline-flex shrink-0 rounded-full p-[2.5px]', ringCls, className)}>
      <span className="rounded-full bg-white p-[2px]">
        <span className={cx('flex items-center justify-center rounded-full bg-ink-gradient font-bold text-white', sz)}>{name.charAt(0).toUpperCase()}</span>
      </span>
    </span>
  );
}
