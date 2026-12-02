import { useEffect, useState, type FormEvent } from 'react';
import { Timestamp } from 'firebase/firestore';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { SettingsIcon, ShieldIcon, WarningIcon } from '@/components/ui/icons';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { appName } from '@/config/env';
import { fetchAppSettings, saveAppSettings } from '@/services/settingsService';
import { isValidPlayStoreUrl } from '@/lib/validators';
import { describeError, isPermissionDenied } from '@/lib/errors';
import { formatTimestamp } from '@/lib/format';

/**
 * App Settings — WEB ONLY.
 *
 * The Android app has no such screen and is not affected: this only manages the
 * Play Store link used by the website. Stored at `settings/app` (single
 * document). The project's current Firestore rules do not cover `settings`, so
 * saving reports the exact rule change required for approval.
 */
export function SettingsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [playStoreUrl, setPlayStoreUrl] = useState('');
  const [updatedAt, setUpdatedAt] = useState<Timestamp | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [ruleNotice, setRuleNotice] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchAppSettings()
      .then((settings) => {
        if (!active) return;
        if (settings) {
          setPlayStoreUrl(settings.playStoreUrl);
          setUpdatedAt(settings.updatedAt);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (isPermissionDenied(err)) {
          setRuleNotice(true);
        } else {
          setLoadError(describeError(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!user) {
      toast.error('You must be signed in as an administrator.');
      return;
    }
    const value = playStoreUrl.trim();
    if (!isValidPlayStoreUrl(value)) {
      setFieldError(
        'Enter a valid HTTPS Google Play app URL, e.g. https://play.google.com/store/apps/details?id=com.example.app',
      );
      return;
    }
    setFieldError(null);
    setSaving(true);
    try {
      await saveAppSettings({ playStoreUrl: value, updatedBy: user.uid });
      setUpdatedAt(Timestamp.now());
      toast.success('Play Store link saved.');
    } catch (err) {
      if (isPermissionDenied(err)) {
        setRuleNotice(true);
        toast.error(
          'Firestore rules do not allow writing settings yet. An administrator-only rule is required.',
        );
      } else {
        toast.error(describeError(err));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="App Settings"
        subtitle="Website-only settings. The Android app is not affected."
      />

      {ruleNotice && (
        <Card className="mb-4 border-amber-500/40 bg-amber-500/5">
          <div className="flex gap-3">
            <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-2 text-sm text-slate-300">
              <p className="font-semibold text-amber-200">
                A Firestore rule is required before settings can be saved.
              </p>
              <p>
                The project's current rules do not define the <code className="rounded bg-ink-800 px-1">settings</code>{' '}
                collection, so reads and writes are denied. This dashboard will never weaken or deploy
                rules on its own. Awaiting approval for the following administrator-only rule:
              </p>
              <pre className="overflow-x-auto rounded-lg border border-ink-700 bg-ink-900/70 p-3 text-xs text-ice-300">
{`match /settings/{docId} {
  allow read: if isSignedIn();
  allow write: if isAdmin();
}`}
              </pre>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-5 lg:col-span-2">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
              <Spinner className="h-6 w-6 text-brand-500" />
              <span className="text-sm">Loading settings…</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5" noValidate>
              <Input label="App name" value={appName} disabled readOnly />

              <Input
                label="Google Play Store URL"
                placeholder="https://play.google.com/store/apps/details?id=com.example.app"
                value={playStoreUrl}
                onChange={(event) => {
                  setPlayStoreUrl(event.target.value);
                  if (fieldError) setFieldError(null);
                }}
                error={fieldError}
                hint="Must be a valid HTTPS Google Play app link (play.google.com/store/apps/details?id=…)."
                disabled={saving}
              />

              {loadError && <p className="text-sm text-danger-400">{loadError}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  {updatedAt
                    ? `Last saved ${formatTimestamp(updatedAt)}`
                    : 'Not saved yet.'}
                </p>
                <Button type="submit" loading={saving} leftIcon={<SettingsIcon className="h-4 w-4" />}>
                  Save changes
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-ice-400">
            <ShieldIcon className="h-5 w-5" />
            <h3 className="text-sm font-semibold text-white">Stored structure</h3>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-ink-700 bg-ink-900/70 p-3 text-xs text-slate-300">
{`settings/app
  appName:      "Boriif Tech"
  playStoreUrl: "https://play.google.com/…"
  updatedAt:    <Timestamp>
  updatedBy:    <admin uid>`}
          </pre>
          <p className="text-xs text-slate-400">
            Only administrators can change this. Authorization is verified against Firebase, never
            from browser state.
          </p>
        </Card>
      </div>
    </div>
  );
}
