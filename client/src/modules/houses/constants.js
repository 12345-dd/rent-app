import { Building, Gauge, House, PlugZap, Split } from 'lucide-react';

/** Same values as the server: a row house has rooms on floors; a flat is one unit. */
export const PROPERTY_OPTIONS = [
  {
    value: 'rowHouse',
    label: 'Row house',
    description: 'Rooms on floors, one family per room',
    icon: House,
  },
  {
    value: 'flat',
    label: 'Flat',
    description: 'One flat, rented to one family',
    icon: Building,
  },
];

export const PROPERTY_LABEL = Object.fromEntries(PROPERTY_OPTIONS.map((o) => [o.value, o.label]));

export const ELECTRICITY_OPTIONS = [
  {
    value: 'submeter',
    label: 'Submeter',
    description: 'Each room has its own meter',
    icon: Gauge,
  },
  {
    value: 'shared',
    label: 'Shared',
    description: 'Main meter units split; own-meter rooms pay their own units',
    icon: Split,
  },
  {
    value: 'none',
    label: 'Not billed',
    description: 'Electricity is included in rent',
    icon: PlugZap,
  },
];

export const ELECTRICITY_LABEL = Object.fromEntries(
  ELECTRICITY_OPTIONS.map((o) => [o.value, o.label]),
);

/** Colours of the rooms grid: green = occupied, grey = vacant, orange = notice. */
export const ROOM_STATUS = {
  occupied: {
    label: 'Occupied',
    card: 'bg-emerald-50/60 ring-emerald-200 hover:ring-emerald-300',
    bar: 'bg-emerald-500',
    pill: 'bg-emerald-500 text-white',
    dot: 'bg-emerald-500',
    soft: 'bg-emerald-100 text-emerald-700',
  },
  notice: {
    label: 'On notice',
    card: 'bg-orange-50/60 ring-orange-200 hover:ring-orange-300',
    bar: 'bg-orange-500',
    pill: 'bg-orange-500 text-white',
    dot: 'bg-orange-500',
    soft: 'bg-orange-100 text-orange-700',
  },
  vacant: {
    label: 'Vacant',
    card: 'bg-white ring-slate-200 hover:ring-slate-300',
    bar: 'bg-slate-300',
    pill: 'bg-slate-200 text-slate-700',
    dot: 'bg-slate-300',
    soft: 'bg-slate-100 text-slate-500',
  },
};

export const STATUS_ORDER = ['occupied', 'notice', 'vacant'];

// Same range as the server: ground floor (0) up to the 3rd floor.
export const MIN_FLOOR = 0;
export const MAX_FLOOR = 3;

/** 0 -> "Ground floor", 1 -> "1st floor", 2 -> "2nd floor", 3 -> "3rd floor". */
export function floorLabel(floor) {
  if (floor === 0) return 'Ground floor';
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[floor] ?? 'th';
  return `${floor}${suffix} floor`;
}

/** Short badge text: 0 -> "G", 2 -> "2". */
export function floorBadge(floor) {
  if (floor === 0) return 'G';
  return String(floor);
}

export const FLOOR_OPTIONS = Array.from({ length: MAX_FLOOR - MIN_FLOOR + 1 }, (_, i) => {
  const floor = MIN_FLOOR + i;
  return { value: floor, label: floorLabel(floor) };
});
