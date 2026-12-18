import { Compass } from 'lucide-react';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-md py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-navy-900 shadow-sm ring-1 ring-slate-200">
        <Compass size={28} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-navy-900">Page not found</h1>
      <p className="mt-1 text-slate-500">This page doesn&apos;t exist or was moved.</p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-navy-900 px-5 font-bold text-white hover:bg-navy-950"
      >
        Go to dashboard
      </Link>
    </section>
  );
}
