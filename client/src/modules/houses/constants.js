import { Gauge, PlugZap, Split } from 'lucide-react';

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
    description: 'One main bill, split between rooms',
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
    card: 'bg-emerald-50 ring-emerald-200 hover:ring-emerald-300',
    bar: 'bg-emerald-500',
    pill: 'bg-emerald-500 text-white',
    dot: 'bg-emerald-500',
  },
  notice: {
    label: 'On notice',
    card: 'bg-orange-50 ring-orange-200 hover:ring-orange-300',
    bar: 'bg-orange-500',
    pill: 'bg-orange-500 text-white',
    dot: 'bg-orange-500',
  },
  vacant: {
    label: 'Vacant',
    card: 'bg-white ring-slate-200 hover:ring-slate-300',
    bar: 'bg-slate-300',
    pill: 'bg-slate-200 text-slate-700',
    dot: 'bg-slate-300',
  },
};

export const STATUS_ORDER = ['occupied', 'notice', 'vacant'];
