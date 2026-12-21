import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import {
  Building2,
  CircleAlert,
  Eye,
  EyeOff,
  Lock,
  ReceiptIndianRupee,
  ShieldCheck,
  User,
  WalletCards,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { login } from './api';
import loginHouse from './assets/login-house.jpg';
import { Logo } from '../../shared/ui/Logo';
import { TextField } from '../../shared/ui/TextField';
import { useAuth } from './useAuth';
import { loginSchema } from './schemas';
import { authStorage } from '../../shared/utils/authStorage';
import { InstallAppButton } from '../../shared/pwa/InstallApp';

/* ───────────── Decorative pieces (hidden from screen readers) ───────────── */

const PHOTO_FEATURES = [
  { icon: Building2, label: 'Houses & rooms' },
  { icon: ReceiptIndianRupee, label: 'Monthly bills' },
  { icon: WalletCards, label: 'Payments' },
];

/** Headline + feature pills that sit at the bottom of the photo. */
function PhotoCaption() {
  return (
    <div className="max-w-md">
      <p className="text-xs font-black tracking-widest text-amber-400 uppercase">
        Our houses, one place
      </p>
      <p className="mt-3 font-display text-3xl leading-tight font-black text-white xl:text-4xl short:text-2xl">
        Every room, every rupee, all in order.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-slate-200 short:hidden">
        Track tenants, meter readings, bills and payments for the family houses.
      </p>
      <ul className="mt-5 flex flex-wrap gap-2 short:mt-3">
        {PHOTO_FEATURES.map(({ icon: Icon, label }) => (
          <li
            key={label}
            className="flex items-center gap-1.5 rounded-full bg-white/10 py-1.5 pr-3.5 pl-2.5 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md"
          >
            <Icon size={14} className="text-amber-400" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Cyan + blue wave shapes in the top-right corner of the white side. */
function CornerWaves() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 260"
      className="pointer-events-none absolute top-0 right-0 hidden w-72 select-none lg:block xl:w-80"
    >
      <path d="M40 0C95 70 170 112 300 122V0Z" fill="#22d3ee" />
      <path d="M135 0c40 80 92 150 165 232V0Z" fill="#1f4bf5" />
    </svg>
  );
}

/* ───────────────────────────────── Page ───────────────────────────────── */

export function LoginPage() {
  const { isLoggedIn, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { name: authStorage.getLastName(), password: '' },
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (session) => {
      signIn(session);
      navigate(location.state?.from?.pathname ?? '/', { replace: true });
    },
  });

  if (isLoggedIn) return <Navigate to="/" replace />;

  return (
    /* Large screens: exactly one screen tall, navy left half + white right half.
       Phones: navy header, then the white form area slides up over it. */
    <main className="flex min-h-dvh flex-col bg-white lg:h-dvh lg:flex-row">
      {/* ───────── Navy panel ───────── */}
      <section className="relative isolate flex shrink-0 flex-col justify-between overflow-hidden bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-16 text-white sm:px-10 lg:w-[48%] lg:p-12 xl:w-1/2 xl:p-14 lg:short:py-8">
        {/* Phones: one soft circle. Large screens: the house photo fills the whole panel. */}
        <div aria-hidden="true" className="absolute -top-24 -left-24 -z-10 size-96 rounded-full bg-navy-700 opacity-35 lg:hidden" />
        <img
          src={loginHouse}
          alt=""
          width="1600"
          height="1067"
          className="absolute inset-0 -z-20 hidden size-full object-cover object-[22%_center] lg:block"
        />
        {/* navy fade at the top and bottom so the logo and footer stay readable */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 hidden bg-linear-to-b from-navy-950/85 via-navy-950/0 via-35% to-navy-950 lg:block" />

        {/* top row */}
        <div className="flex items-center justify-center motion-safe:animate-fade-up lg:justify-between">
          <Logo size="lg" tone="light" />
          <div className="hidden text-right lg:block">
            <p className="text-xs font-black tracking-widest text-amber-400 uppercase">
              Family Edition
            </p>
            <p className="text-[11px] font-semibold text-slate-300">
              Rent &amp; Tenant Management System
            </p>
          </div>
        </div>

        {/* caption at the bottom of the photo (large screens only) */}
        <div className="mt-auto hidden pt-8 pb-6 motion-safe:animate-fade-up lg:block short:pb-4 [animation-delay:120ms]">
          <PhotoCaption />
        </div>

        {/* footer row */}
        <div className="hidden items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs text-slate-200 lg:flex">
          <p className="font-semibold tracking-wide">
            <span className="font-extrabold text-white">Rent Manager:</span> Houses, rooms, rent
            &amp; bills
          </p>
          <p className="text-[11px] text-slate-300">Family use only</p>
        </div>
      </section>

      {/* ───────── White side with the form ───────── */}
      <section className="relative z-10 -mt-8 flex flex-1 flex-col items-center justify-start overflow-hidden rounded-t-[28px] sm:justify-center bg-white px-6 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-18px_rgba(2,12,27,0.45)] sm:-mt-10 sm:px-12 sm:py-12 lg:mt-0 lg:overflow-y-auto lg:rounded-none lg:px-16 lg:shadow-none xl:px-20 lg:short:py-6">
        <CornerWaves />

        <div className="relative z-10 w-full max-w-[480px] bg-white motion-safe:animate-fade-up sm:max-w-[510px] sm:rounded-lg sm:border sm:border-slate-100 sm:p-12 sm:shadow-[0_16px_50px_-12px_rgba(0,0,0,0.14)] lg:short:p-9 [animation-delay:80ms]">
          <div className="mb-6 text-center sm:mb-8">
            <h1 className="font-display text-3xl font-black tracking-tight text-navy-900 sm:text-4xl">
              Welcome Back
            </h1>
            <p className="mt-2 text-xs font-medium tracking-wide text-slate-500 sm:text-sm">
              Log in to your <span className="font-bold text-navy-900">Rent Management System</span>
            </p>
          </div>

          {loginMutation.isError && (
            <p
              role="alert"
              className="mb-6 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700 motion-safe:animate-pop-in"
            >
              <CircleAlert size={16} className="shrink-0" aria-hidden="true" />
              {loginMutation.error.message}
            </p>
          )}

          <form
            noValidate
            onSubmit={handleSubmit((values) => loginMutation.mutate(values))}
            className="space-y-5"
          >
            <TextField
              label="Your name"
              hideLabel
              icon={User}
              type="text"
              autoComplete="username"
              autoCapitalize="words"
              maxLength={40}
              placeholder="Your Name"
              error={errors.name?.message}
              {...register('name')}
            />

            <div>
              <TextField
                label="Family password"
                hideLabel
                icon={Lock}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Family Password"
                error={errors.password?.message}
                endSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="grid size-10 place-items-center rounded-lg text-slate-400 transition-colors hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff size={20} strokeWidth={1.8} />
                    ) : (
                      <Eye size={20} strokeWidth={1.8} />
                    )}
                  </button>
                }
                {...register('password')}
              />
              <p className="mt-2.5 text-right text-xs font-bold text-slate-600">
                Forgot password? Ask the admin.
              </p>
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="mt-4 w-full cursor-pointer rounded-lg bg-navy-900 px-6 py-4 text-sm font-black tracking-widest text-white uppercase shadow-md transition-all duration-150 hover:bg-navy-950 hover:shadow-lg active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 sm:text-base"
            >
              {loginMutation.isPending ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold whitespace-nowrap text-slate-600">
            <ShieldCheck className="size-3.5 text-navy-900" aria-hidden="true" />
            Private app · family use only
          </p>
          <InstallAppButton variant="login" />
        </div>
      </section>
    </main>
  );
}
