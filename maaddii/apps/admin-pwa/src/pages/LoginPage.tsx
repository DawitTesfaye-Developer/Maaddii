import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Icon } from '../components/Icon';
import { AlertTriangle } from '../lib/icons';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(phone, password);
      nav('/');
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left brand panel */}
      <div className="hidden lg:flex w-1/2 bg-slate-900 relative overflow-hidden flex-col justify-between p-16">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl" />

        <div className="relative flex items-center gap-3">
          <img src="/logo.svg" alt="Maaddii" className="w-10 h-10" />
          <div>
            <div className="text-white font-bold text-lg">Maaddii</div>
            <div className="text-2xs text-slate-500 uppercase tracking-widest font-semibold">Admin Console</div>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
            Command the delivery flow.
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Real-time operations, financial oversight, and rider dispatch for Ethiopia's premier food network.
          </p>
        </div>

        <div className="relative text-2xs text-slate-600">
          © {new Date().getFullYear()} Maaddii · Addis Ababa
        </div>
      </div>

      {/* Right form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src="/logo.svg" alt="Maaddii" className="w-10 h-10" />
            <div>
              <div className="font-bold text-lg text-slate-900">Maaddii</div>
              <div className="text-2xs text-slate-500 uppercase tracking-widest font-semibold">Admin</div>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Sign in</h2>
          <p className="text-base text-slate-500 mt-1 mb-8">
            Enter your credentials to access the console.
          </p>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-100 flex items-start gap-2">
              <Icon icon={AlertTriangle} size={16} className="text-red-600 mt-0.5 shrink-0" />
              <div className="text-sm font-medium text-red-700">{error}</div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Phone number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251911000001"
                className="input tabular"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          <button disabled={loading} className="btn-primary w-full mt-8 py-3 text-base">
            {loading ? 'Authenticating…' : 'Sign in'}
          </button>

          <p className="text-center text-xs text-slate-400 mt-6">
            Secure access · Authorized personnel only
          </p>
        </form>
      </div>
    </div>
  );
}