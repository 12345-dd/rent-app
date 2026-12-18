import { House } from 'lucide-react';

const SIZES = {
  sm: { box: 'size-10 rounded-lg', icon: 20, name: 'text-[0.95rem]', tag: 'text-[0.6rem]' },
  lg: { box: 'size-12 rounded-xl', icon: 24, name: 'text-base', tag: 'text-[0.65rem]' },
};

/**
 * App mark + two-line name ("RENT MANAGER" / gold "HOUSES & ROOMS").
 * `tone="light"` is for the navy background.
 */
export function Logo({ size = 'sm', tone = 'dark', showName = true }) {
  const s = SIZES[size];
  const light = tone === 'light';
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`grid shrink-0 place-items-center ${s.box} ${
          light
            ? 'bg-white/5 text-amber-400 ring-1 ring-amber-400/50'
            : 'bg-navy-900 text-amber-400 shadow-md shadow-navy-900/25'
        }`}
      >
        <House size={s.icon} strokeWidth={2.2} aria-hidden="true" />
      </span>
      {showName && (
        <span className="leading-tight whitespace-nowrap">
          <span
            className={`block font-extrabold tracking-wide uppercase ${s.name} ${
              light ? 'text-white' : 'text-navy-900'
            }`}
          >
            Rent Manager
          </span>
          <span className={`block font-bold tracking-[0.2em] text-amber-500 uppercase ${s.tag}`}>
            Houses &amp; Rooms
          </span>
        </span>
      )}
    </span>
  );
}
