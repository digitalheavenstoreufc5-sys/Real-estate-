import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen flex-col items-center justify-center bg-sand-50 px-4 text-center">
      <p className="text-sm font-bold tracking-widest text-brand-700 uppercase">404 · Not Available</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">This property is not available right now</h1>
      <p className="mt-3 max-w-md text-sm text-stone-600">
        The listing you are looking for may have been sold, rented, removed or unpublished. Browse our current available properties instead.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/properties" className="btn-primary btn-md">Browse Available Properties</Link>
        <Link href="/" className="btn-secondary btn-md">Go to Homepage</Link>
      </div>
    </main>
  );
}
