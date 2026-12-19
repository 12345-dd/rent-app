import { Banknote, Smartphone } from 'lucide-react';

export const MODE_OPTIONS = [
  { value: 'cash', label: 'Cash', description: 'Paid in cash', icon: Banknote },
  { value: 'upi', label: 'UPI', description: 'GPay, PhonePe…', icon: Smartphone },
];

export const MODE_LABEL = { cash: 'Cash', upi: 'UPI' };
