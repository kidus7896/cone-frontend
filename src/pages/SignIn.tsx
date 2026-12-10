import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  RotateCcw,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useLanguage } from '../context/LanguageContext';
import { ErrorMessage } from '../components/ErrorMessage';
import { USE_MOCK, API_BASE_URL } from '../api/config';

// "customer" is the normal sign-in. "admin" is the separate staff sign-in at /admin/login:
// it never creates accounts and always ends in the admin area.
export const SignIn: React.FC<{ mode?: 'customer' | 'admin' }> = ({ mode = 'customer' }) => {
  const isAdminMode = mode === 'admin';
  const { loginWithOtp, verifyMfa, requestOtp, isAuthenticated, user, logout } = useAuth();
  const { navigate, queryParams, setMeta } = useRouter();
  const { t } = useLanguage();

  const redirectPath = isAdminMode ? '/admin' : queryParams.get('redirect') || '/';

  // Step 1: email input, Step 2: 6-digit email code, Step 3: 6-digit Staff MFA Authenticator code
  const [step, setStep] = useState<'email' | 'verify' | 'mfa'>('email');
  const [email, setEmail] = useState<string>('');

  // 6 digit SMS code inputs
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [privacyConsent, setPrivacyConsent] = useState<boolean>(true);

  // Staff MFA state
  const [mfaToken, setMfaToken] = useState<string>('');
  const [mfaDigits, setMfaDigits] = useState<string[]>(['', '', '', '', '', '']);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<any>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Resend countdown
  const [resendSeconds, setResendSeconds] = useState<number>(60);
  const digitInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const mfaInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAdminMode) {
      setMeta('Staff sign-in - Cone', 'Cone staff sign-in.');
    } else {
      setMeta('Sign In to Cone - Addis Ababa Classifieds', 'Sign in with your email address. We send you a 6-digit code.');
    }

    const isStaff = user?.role === 'moderator' || user?.role === 'super_admin';
    if (isAuthenticated && (!isAdminMode || isStaff)) {
      navigate(redirectPath);
    }
  }, [isAuthenticated, redirectPath, isAdminMode, user]);

  // Countdown timer for resend
  useEffect(() => {
    let timer: any;
    if (step === 'verify' && resendSeconds > 0) {
      timer = setInterval(() => {
        setResendSeconds((s) => s - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, resendSeconds]);

  // Step 1: Send OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError({
        code: 'INVALID_EMAIL',
        message: 'Please enter a valid email address',
        fields: { email: 'Enter a valid email address, like name@example.com' },
      });
      return;
    }

    try {
      setIsLoading(true);
      const res = await requestOtp(email.trim());
      setInfoMessage(res.message);
      setStep('verify');
      setResendSeconds(60);
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => {
        digitInputRefs.current[0]?.focus();
      }, 100);
    } catch (err: any) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle 6-digit box helpers (shared between OTP & MFA)
  const makeDigitHandlers = (
    digits: string[],
    setDigits: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => ({
    onChange: (index: number, value: string) => {
      if (!/^\d*$/.test(value)) return;
      const newDigits = [...digits];
      newDigits[index] = value.slice(-1);
      setDigits(newDigits);
      if (value && index < 5) {
        refs.current[index + 1]?.focus();
      }
    },
    onKeyDown: (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace' && !digits[index] && index > 0) {
        refs.current[index - 1]?.focus();
      }
    },
    onPaste: (e: React.ClipboardEvent) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text').trim().slice(0, 6);
      if (/^\d+$/.test(pasted)) {
        const newDigits = [...digits];
        pasted.split('').forEach((char, idx) => {
          if (idx < 6) newDigits[idx] = char;
        });
        setDigits(newDigits);
        const nextFocus = Math.min(5, pasted.length);
        refs.current[nextFocus]?.focus();
      }
    },
  });

  const otpHandlers = makeDigitHandlers(otpDigits, setOtpDigits, digitInputRefs);
  const mfaHandlers = makeDigitHandlers(mfaDigits, setMfaDigits, mfaInputRefs);

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join('');

    if (code.length !== 6) {
      setError({
        code: 'INCOMPLETE_CODE',
        message: 'Please enter all 6 digits of the verification code.',
        fields: { code: '6 digits required' },
      });
      return;
    }

    if (!isAdminMode && !privacyConsent) {
      setError({
        code: 'CONSENT_REQUIRED',
        message: t.auth.privacyError,
        fields: { privacy_consent: 'Required for account registration' },
      });
      return;
    }

    try {
      setIsLoading(true);
      // The staff page never creates accounts, so it never sends consent.
      const res = await loginWithOtp(email.trim(), code, isAdminMode ? false : privacyConsent);
      if (!isAdminMode && res.mfaRequired) {
        // Staff accounts have their own sign-in page; keep this page free of any staff steps.
        setStep('email');
        setOtpDigits(['', '', '', '', '', '']);
        setError({
          code: 'USE_STAFF_SIGN_IN',
          message: 'This email cannot sign in here. If you are a Cone team member, use the staff sign-in page.',
        });
        return;
      }
      if (isAdminMode && !res.mfaRequired) {
        // A normal customer account: sign it out again and refuse.
        await logout();
        setStep('email');
        setOtpDigits(['', '', '', '', '', '']);
        setError({ code: 'NOT_STAFF', message: 'This email is not a staff account.' });
        return;
      }
      if (res.mfaRequired) {
        setMfaToken(res.mfaToken);
        setMfaDigits(['', '', '', '', '', '']);
        setInfoMessage(t.auth.mfaSessionNote);
        setStep('mfa');
        setTimeout(() => {
          mfaInputRefs.current[0]?.focus();
        }, 100);
        return;
      }
      navigate(redirectPath);
    } catch (err: any) {
      if (isAdminMode && (err?.fields?.consent || err?.fields?.privacy_consent)) {
        setError({ code: 'NOT_STAFF', message: 'This number is not a staff account.' });
      } else {
        setError(err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Verify Staff Authenticator MFA
  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = mfaDigits.join('');

    if (code.length !== 6) {
      setError({
        code: 'INCOMPLETE_CODE',
        message: 'Please enter the 6-digit code from your authenticator app.',
        fields: { code: '6 digits required' },
      });
      return;
    }

    try {
      setIsLoading(true);
      const staffUser = await verifyMfa(mfaToken, code);
      navigate(staffUser.role === 'moderator' || staffUser.role === 'super_admin' ? '/admin' : '/');
    } catch (err: any) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick autofill mock code for easy testing
  const handleUseMockCode = () => {
    if (step === 'mfa') {
      setMfaDigits(['1', '2', '3', '4', '5', '6']);
    } else {
      setOtpDigits(['1', '2', '3', '4', '5', '6']);
    }
  };

  const heading = isAdminMode && step === 'email'
    ? 'Staff sign-in'
    : step === 'email'
      ? t.auth.signInTitle
      : step === 'verify'
      ? t.auth.verifyTitle
      : t.auth.mfaTitle;

  const subheading = isAdminMode && step === 'email'
    ? 'For Cone moderators and administrators only.'
    : step === 'email'
      ? t.auth.signInSub
      : step === 'verify'
      ? t.auth.verifySub.replace('{email}', email.trim())
      : t.auth.mfaSub;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Header */}
        <div
          onClick={() => navigate('/')}
          className="flex items-center justify-center gap-2.5 cursor-pointer mb-6"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-2xl shadow-sm">
            ▲
          </div>
          <span className="text-3xl font-black tracking-tight text-slate-950">CONE</span>
        </div>

        <h2 className="text-center text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          {heading}
        </h2>
        <p className="mt-1.5 text-center text-xs text-slate-500 max-w-sm mx-auto">
          {subheading}
        </p>
        {isAdminMode && (
          <p
            data-testid="data-mode"
            className={`mt-2 text-center text-[11px] font-bold ${USE_MOCK ? 'text-amber-600' : 'text-emerald-700'}`}
          >
            {USE_MOCK ? 'Sample data (demo). Add ?live=1 to the address to use the real server.' : `Connected to the real server: ${API_BASE_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '')}`}
          </p>
        )}
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          {/* Error Banner */}
          <ErrorMessage error={error} onDismiss={() => setError(null)} className="mb-4" />

          {/* Info Toast */}
          {infoMessage && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {step === 'email' ? (
            /* STEP 1: Email input */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  {t.auth.emailLabel}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className={`w-full rounded-xl border py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                      error?.fields?.email
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20'
                    }`}
                  />
                </div>
                {error?.fields?.email && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">{error.fields.email}</p>
                )}
                <p className="text-[11px] text-slate-500 mt-1.5">{t.auth.emailHint}</p>
              </div>

              {!isAdminMode && (
              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                  />
                  <span className="text-xs text-slate-600 leading-snug">
                    {t.auth.privacyConsent}
                  </span>
                </label>
                {error?.fields?.privacy_consent && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">{error.fields.privacy_consent}</p>
                )}
              </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-3 px-4 text-xs font-bold text-white transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{isLoading ? t.auth.sendingCode : t.auth.sendCode}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* Demo shortcuts: only in sample-data mode. Staff numbers appear only on the staff page. */}
              {USE_MOCK && (
                <div className="pt-4 border-t border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Demo mode
                  </div>
                  {isAdminMode ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEmail('moderator@cone.test')}
                        className="rounded-lg bg-slate-100 hover:bg-slate-200 py-1.5 px-2 text-xs font-mono font-medium text-slate-700"
                      >
                        Moderator
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmail('admin@cone.test')}
                        className="rounded-lg bg-emerald-50 hover:bg-emerald-100 py-1.5 px-2 text-xs font-mono font-semibold text-emerald-800 border border-emerald-200"
                      >
                        Super admin
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEmail('user@cone.test')}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 py-1.5 px-3 text-xs font-mono font-medium text-slate-700"
                    >
                      Use a sample email
                    </button>
                  )}
                </div>
              )}
            </form>
          ) : step === 'verify' ? (
            /* STEP 2: 6-digit email code */
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-2 text-center">
                  {t.auth.codeLabel}
                </label>

                <div className="flex justify-between gap-2 max-w-xs mx-auto" onPaste={otpHandlers.onPaste}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        digitInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => otpHandlers.onChange(idx, e.target.value)}
                      onKeyDown={(e) => otpHandlers.onKeyDown(idx, e)}
                      className={`h-12 w-11 rounded-xl border text-center font-mono text-xl font-black text-slate-900 focus:bg-white focus:outline-none focus:ring-2 shadow-2xs ${
                        error?.fields?.code
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-300 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20'
                      }`}
                    />
                  ))}
                </div>
                {error?.fields?.code && (
                  <p className="text-xs text-rose-600 mt-2 font-medium text-center">{error.fields.code}</p>
                )}
              </div>

              {USE_MOCK && (
              <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>Mock Code: <strong>123456</strong></span>
                </div>
                <button
                  type="button"
                  onClick={handleUseMockCode}
                  className="font-bold underline text-emerald-900 hover:text-emerald-950"
                >
                  Autofill
                </button>
              </div>
              )}

              {/* Verify Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-3 px-4 text-xs font-bold text-white transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{isLoading ? t.auth.verifying : t.auth.verifyButton}</span>
                <CheckCircle className="h-4 w-4" />
              </button>

              {/* Resend and change number controls */}
              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setStep('email');
                  }}
                  className="hover:text-slate-800 font-medium"
                >
                  &larr; {t.auth.changeEmail}
                </button>

                {resendSeconds > 0 ? (
                  <span className="text-slate-400 font-mono">
                    {t.auth.resendIn.replace('{seconds}', String(resendSeconds))}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="font-bold text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t.auth.resendCode}</span>
                  </button>
                )}
              </div>
            </form>
          ) : (
            /* STEP 3: Staff Authenticator 6-digit MFA */
            <form onSubmit={handleVerifyMfa} className="space-y-5">
              <div className="flex items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-xs">
                  <KeyRound className="h-6 w-6" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-2 text-center">
                  {t.auth.mfaCodeLabel}
                </label>

                <div className="flex justify-between gap-2 max-w-xs mx-auto" onPaste={mfaHandlers.onPaste}>
                  {mfaDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        mfaInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => mfaHandlers.onChange(idx, e.target.value)}
                      onKeyDown={(e) => mfaHandlers.onKeyDown(idx, e)}
                      className={`h-12 w-11 rounded-xl border text-center font-mono text-xl font-black text-slate-900 focus:bg-white focus:outline-none focus:ring-2 shadow-2xs ${
                        error?.fields?.code
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-300 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20'
                      }`}
                    />
                  ))}
                </div>
                {error?.fields?.code && (
                  <p className="text-xs text-rose-600 mt-2 font-medium text-center">{error.fields.code}</p>
                )}
              </div>

              {/* Verify MFA Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 py-3 px-4 text-xs font-bold text-white transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="h-4 w-4 text-emerald-400" />
                <span>{isLoading ? t.auth.mfaVerifying : t.auth.mfaVerifyButton}</span>
              </button>

              <div className="flex items-center justify-center pt-1 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setMfaToken('');
                    setStep('email');
                  }}
                  className="hover:text-slate-800 font-medium"
                >
                  &larr; {t.auth.mfaBackToEmail}
                </button>
              </div>
            </form>
          )}

          {/* Safe authentication badge */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>{isAdminMode ? 'Staff access is logged' : 'Passwordless sign-in by email code'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

