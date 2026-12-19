import { LoaderCircle } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-navy-900 text-white shadow-md hover:bg-navy-950 hover:shadow-lg',
  accent: 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700',
  secondary: 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50',
  danger: 'bg-red-600 text-white shadow-lg shadow-red-600/20 hover:bg-red-700',
  whatsapp: 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100',
};

const SIZES = {
  // 48px+ tall: the recommended minimum touch target on phones.
  xl: 'min-h-14 px-6 text-base sm:min-h-15',
  lg: 'min-h-14 px-6 text-base',
  md: 'min-h-12 px-5 text-base',
  sm: 'min-h-10 px-3 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-all duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
        'active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {loading ? (
        <>
          <LoaderCircle className="animate-spin" size={20} aria-hidden="true" />
          Please wait…
        </>
      ) : (
        children
      )}
    </button>
  );
}
