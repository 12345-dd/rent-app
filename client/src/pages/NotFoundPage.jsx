import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="space-y-4 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/" className="font-semibold text-emerald-700">
        Go to dashboard
      </Link>
    </section>
  );
}
