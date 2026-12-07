/** Join the waitlist (the demo-day QR code opens /waitlist?src=demo_day). Public: no account. */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Button, ErrorAlert } from '../components/ui';
import { api } from '../lib/api';
import { useAction } from '../lib/hooks';

type Role = 'homeowner' | 'shop' | 'technician';
const ROLES: { value: Role; label: string; icon: string }[] = [
  { value: 'homeowner', label: 'Homeowner', icon: 'home' },
  { value: 'shop', label: 'HVAC shop', icon: 'building' },
  { value: 'technician', label: 'Technician', icon: 'wrench' },
];

export function WaitlistPage() {
  const [params] = useSearchParams();
  const source = (params.get('src') ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || undefined;
  const [role, setRole] = useState<Role>('homeowner');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [zip, setZip] = useState('');
  const [done, setDone] = useState(false);

  const join = useAction(async () => {
    if (zip && !/^\d{5}$/.test(zip.trim())) throw new Error('Enter a 5-digit ZIP code, or leave it empty.');
    await api.joinWaitlist({
      role, name: name.trim(), email: email.trim(),
      company: role === 'shop' && company.trim() ? company.trim() : null,
      zip_code: zip.trim() || null, source,
    });
    setDone(true);
  });
  const onSubmit = (e: FormEvent) => { e.preventDefault(); void join.run(); };

  return (
    <div className="auth-page start-page">
      <main className="start-card">
        <div className="start-head">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}><Logo size={52} /></div>
          <h1 style={{ fontSize: 26, margin: 0, textAlign: 'center' }}>
            {done ? "You're on the list" : 'Join the HVAC Connect waitlist'}
          </h1>
          <p className="muted" style={{ margin: '6px 0 0', textAlign: 'center' }}>
            {done
              ? "Thanks! We'll email you when HVAC Connect opens in your area."
              : "We're starting with shops in Atlanta. Tell us who you are and we'll let you know when you can use it."}
          </p>
        </div>

        {done ? (
          <div className="card stack" style={{ padding: 20 }}>
            <p style={{ margin: 0 }}><Icon name="check" size={16} /> Signed up as <b>{email.trim()}</b>.</p>
            <Link to="/start" className="small">Try the live prototype →</Link>
          </div>
        ) : (
          <form className="card stack" style={{ padding: 22 }} onSubmit={onSubmit}>
            <div className="field">
              <span className="label" id="role-label">I'm a…</span>
              <div className="row" role="radiogroup" aria-labelledby="role-label" style={{ gap: 8, flexWrap: 'wrap' }}>
                {ROLES.map((r) => (
                  <button key={r.value} type="button" role="radio" aria-checked={role === r.value}
                    className="chip" aria-pressed={role === r.value} onClick={() => setRole(r.value)}>
                    <Icon name={r.icon} size={14} /> {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="wl-name">Your name</label>
              <input id="wl-name" className="input" autoComplete="name" required maxLength={80} value={name}
                onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="wl-email">Email</label>
              <input id="wl-email" className="input" type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </div>
            {role === 'shop' ? (
              <div className="field">
                <label htmlFor="wl-company">Shop name</label>
                <input id="wl-company" className="input" autoComplete="organization" maxLength={120} value={company}
                  onChange={(e) => setCompany(e.target.value)} />
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="wl-zip">ZIP code <span className="muted">(optional)</span></label>
              <input id="wl-zip" className="input" inputMode="numeric" autoComplete="postal-code" maxLength={5}
                value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ''))} />
            </div>
            <ErrorAlert message={join.error} />
            <Button type="submit" variant="primary" busy={join.busy} icon="mail">Join the waitlist</Button>
            <p className="small muted" style={{ margin: 0 }}>
              We only use your email to tell you when HVAC Connect is available. No spam.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
