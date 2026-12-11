import { Injectable, signal } from '@angular/core';
import {
  createClient,
  Provider,
  Session,
  SupabaseClient,
} from '@supabase/supabase-js';
import { getEnvOptional } from '../../util/env';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _url = getEnvOptional('SUPABASE_URL');
  private readonly _key = getEnvOptional('SUPABASE_PUBLISHABLE_KEY');
  // PKCE returns `?code=` in the query string, which doesn't clash with the
  // app's hash-based routing (the implicit flow would put tokens in the hash).
  private readonly _client: SupabaseClient | null =
    this._url && this._key
      ? createClient(this._url, this._key, { auth: { flowType: 'pkce' } })
      : null;

  readonly session = signal<Session | null>(null);
  readonly isReady = signal(false);
  /** Error passed back by the provider after a failed OAuth redirect. */
  readonly oauthError = signal<string | null>(null);
  /** If Supabase isn't configured the app is not gated (keeps local dev working). */
  readonly isConfigured = !!this._client;

  constructor() {
    if (!this._client) {
      this.isReady.set(true);
      return;
    }
    // getSession() waits for supabase-js to exchange an OAuth `?code=` first.
    this._client.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      this._readAndClearOAuthParams();
      this.isReady.set(true);
    });
    this._client.auth.onAuthStateChange((_evt, session) => this.session.set(session));
  }

  async whenReady(): Promise<void> {
    while (!this.isReady()) {
      await new Promise((r) => setTimeout(r, 20));
    }
  }

  isLoggedIn(): boolean {
    return !this.isConfigured || !!this.session();
  }

  async signIn(email: string, password: string): Promise<string | null> {
    const { error } = await this._client!.auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  }

  async signUp(email: string, password: string): Promise<string | null> {
    const { data, error } = await this._client!.auth.signUp({ email, password });
    if (error) return error.message;
    return data.session ? null : 'Check your email to confirm your account, then sign in.';
  }

  /** Redirects to the provider; on return the session is picked up at startup. */
  async signInWithProvider(provider: Provider): Promise<string | null> {
    const { error } = await this._client!.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    return error?.message ?? null;
  }

  async signOut(): Promise<void> {
    await this._client?.auth.signOut();
  }

  private _readAndClearOAuthParams(): void {
    const url = new URL(window.location.href);
    const err = url.searchParams.get('error_description');
    if (err) this.oauthError.set(err);
    const keys = ['code', 'error', 'error_code', 'error_description', 'state'];
    if (keys.some((k) => url.searchParams.has(k))) {
      keys.forEach((k) => url.searchParams.delete(k));
      window.history.replaceState(null, '', url.toString());
    }
  }
}
