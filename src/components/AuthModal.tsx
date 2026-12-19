import { useState } from 'react';
import { X, ArrowRight, ShieldCheck, UserCheck, Loader2 } from 'lucide-react';
import { DEMO_USERS } from '../data/seedData';
import type { DemoUserProfile } from '../types/carelink';
import { signInWithGoogle } from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSelectUser: (user: DemoUserProfile) => void;
}

export function AuthModal({ open, onClose, onSelectUser }: AuthModalProps) {
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoadingGoogle(true);
    try {
      const fbUser = await signInWithGoogle();
      const isSuper = fbUser.email === 'meghraj272004@gmail.com';
      onSelectUser({
        uid: fbUser.uid,
        name: fbUser.displayName || 'CareLink Member',
        email: fbUser.email || '',
        role: isSuper ? 'super_admin' : 'patient',
        roleLabel: isSuper ? 'Platform Super Admin' : 'Patient',
        hospitalId: 'hosp-apex',
        hospitalName: isSuper ? 'All Hospitals (Global)' : 'Apex Metro Medical Center',
        branchId: 'br-apex-main',
        mrn: `CL-USR-${fbUser.uid.slice(0, 4).toUpperCase()}`,
        isLiveFirebase: true,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed. You can also explore any role in demo mode below.'
      );
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1D2A]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to CareLink"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E5EAF0] dark:border-[#1E3A52]">
          <div>
            <h2 className="text-xl font-bold text-[#102B42] dark:text-white">
              Access CareLink
            </h2>
            <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">
              Sign in with Google for cloud persistence, or choose a clearly labeled demonstration role below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 rounded-lg text-[#5B6B7F] hover:bg-[#F7F9FC] dark:text-slate-300 dark:hover:bg-[#0B1D2A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-5 border-b border-[#E5EAF0] dark:border-[#1E3A52]">
          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={loadingGoogle}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-[#102B42] dark:bg-[#0D9488] text-white font-medium text-sm hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            {loadingGoogle ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#22D3EE] dark:text-white" />
            )}
            <span>Continue with Google (Live Firebase Auth)</span>
          </button>
          {error && (
            <p className="mt-3 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#102B42] dark:text-white">
              Demonstration Workspaces
            </h3>
            <span className="text-xs text-[#5B6B7F] dark:text-slate-300">
              Sample data · No credentials required
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.uid}
                type="button"
                onClick={() => {
                  onSelectUser(demo);
                  onClose();
                }}
                className="group text-left px-4 py-3 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] hover:border-[#0D9488] bg-[#F7F9FC] dark:bg-[#0B1D2A] transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                    <span className="text-sm font-semibold text-[#102B42] dark:text-white truncate">
                      {demo.roleLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300 truncate mt-0.5">
                    {demo.name} · {demo.role === 'super_admin' ? 'All Tenants' : 'Apex Metro'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#5B6B7F] group-hover:text-[#0D9488] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
