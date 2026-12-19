import { Building2, History, LayoutDashboard, ReceiptIndianRupee, Users, Wallet } from 'lucide-react';

/**
 * The app's main sections, grouped as they appear in the sidebar.
 * `soon: true` items are shown greyed out until their step is built;
 * then add `to` and remove `soon`. `title` is shown in the top bar; `short` is the label in the phone bottom bar.
 */
export const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', short: 'Home', title: 'Dashboard', icon: LayoutDashboard, to: '/', end: true }],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Houses & rooms', short: 'Houses', title: 'Houses', icon: Building2, to: '/houses' },
      { label: 'Tenants', icon: Users, to: '/tenants' },
      { label: 'Billing', icon: ReceiptIndianRupee, to: '/billing' },
      { label: 'Payments', icon: Wallet, to: '/payments' },
      { label: 'Past tenants', short: 'Past', icon: History, to: '/past-tenants' },
    ],
  },
];

/** Title for the top bar, from the current path. */
export function pageTitle(pathname) {
  if (pathname.endsWith('/move-in')) return 'Move in';
  if (pathname.endsWith('/move-out')) return 'Move out';
  if (pathname.startsWith('/bills/')) return 'Bill';
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (!item.to) continue;
      const match = item.end ? pathname === item.to : pathname.startsWith(item.to);
      if (match) return item.title ?? item.label;
    }
  }
  return 'Rent Manager';
}
