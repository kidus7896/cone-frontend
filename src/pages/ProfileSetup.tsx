import React, { useEffect, useState } from 'react';
import { MapPin, User as UserIcon, Mail, ArrowRight } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { ErrorMessage } from '../components/ErrorMessage';
import { isProfileComplete } from '../utils/profile';

/** Shown once, right after a new customer signs in. Name and area are required. */
export const ProfileSetup: React.FC = () => {
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth();
  const { navigate, queryParams, setMeta } = useRouter();
  const redirect = queryParams.get('redirect') || '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<any>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setMeta('Welcome to Cone', 'Tell us your name and area to finish setting up your account.');
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) navigate('/signin?redirect=/welcome');
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (user) {
      setName(/^Addis User \(/.test(user.name ?? '') ? '' : user.name ?? '');
      setEmail(user.email ?? '');
      setArea(user.area_name ?? '');
      if (isProfileComplete(user)) navigate(redirect);
    }
  }, [user?.id]);

  useEffect(() => {
    apiClient.getAreas().then(setAreas).catch((e) => setError(e));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Please enter your name (at least 2 letters)';
    if (!area) errs.areaId = 'Please choose your area';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = 'Enter a valid email or leave it empty';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      setSaving(true);
      await apiClient.updateMe({ name: name.trim(), email: email.trim() ? email.trim() : null, areaId: area });
      await refreshUser();
      navigate(redirect);
    } catch (err: any) {
      if (err?.fields) setFieldErrors(err.fields);
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const input = (bad?: string) =>
    `w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-slate-900 bg-white focus:outline-none ${
      bad ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 focus:border-emerald-500'
    }`;

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <form onSubmit={save} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div>
          <h1 className="text-xl font-black text-slate-900" data-testid="welcome-heading">Welcome to Cone</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tell us who you are and where you are in Addis Ababa. Buyers see your name and area on your ads.
          </p>
        </div>

        {error && <ErrorMessage error={error} onDismiss={() => setError(null)} />}

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">Your name *</label>
          <div className="relative">
            <input value={name} onChange={(e) => setName(e.target.value)} className={input(fieldErrors.name)} placeholder="e.g. Abebe Kebede" maxLength={80} />
            <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          </div>
          {fieldErrors.name && <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.name}</p>}
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">Your area *</label>
          <div className="relative">
            <select value={area} onChange={(e) => setArea(e.target.value)} className={input(fieldErrors.areaId)}>
              <option value="">-- Choose your area --</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}, Addis Ababa</option>
              ))}
            </select>
            <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          </div>
          {fieldErrors.areaId && <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.areaId}</p>}
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">Email (optional)</label>
          <div className="relative">
            <input value={email} onChange={(e) => setEmail(e.target.value)} className={input(fieldErrors.email)} placeholder="you@example.com" inputMode="email" />
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          </div>
          {fieldErrors.email && <p className="text-xs text-rose-600 mt-1 font-medium">{fieldErrors.email}</p>}
        </div>

        <button type="submit" disabled={saving} className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
          {saving ? 'Saving...' : 'Continue'} {!saving && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
