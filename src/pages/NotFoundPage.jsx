import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="bg-white border border-stone-200 rounded-xl  p-10">
        <p className="text-sm font-bold text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-stone-600">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
          >
            Back to Home
          </Link>
          <Link
            to="/dashboard"
            className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-paper transition-colors"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
