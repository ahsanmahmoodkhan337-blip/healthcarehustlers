'use client';

import { useActionState } from 'react';
import { signIn, type LoginState } from './actions';

export default function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="stack" style={{ gap: 16 }}>
      {notice && <div className="notice bad">{notice}</div>}
      <label className="f">Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="f">Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {state.error && <div className="notice bad" role="alert">{state.error}</div>}
      <button className="btn" style={{ height: 52, fontSize: 16 }} disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
