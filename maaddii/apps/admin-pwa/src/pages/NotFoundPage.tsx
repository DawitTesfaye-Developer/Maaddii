import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="p-6 max-w-lg">
      <div className="card p-8 text-center">
        <div className="text-5xl mb-3">🧭</div>
        <h1 className="text-xl font-bold text-ink mb-1">Page not found</h1>
        <p className="text-sm text-slate-500 mb-5">That route doesn’t exist in the admin console.</p>
        <Link to="/" className="btn-primary">Back to Overview</Link>
      </div>
    </div>
  );
}