import { Injectable, signal } from '@angular/core';
import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';
import { getEnvOptional } from '../../util/env';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _url = getEnvOptional('SUPABASE_URL');
  private readonly _key = getEnvOptional('SUPABASE_PUBLISHABLE_KEY');
  private readonly _client: SupabaseClient | null =
    this._url && this._key ? createClient(this._url, this._key) : null;

  readonly session = signal<Session | null>(null);
  readonly isReady = signal(false);
  /** If Supabase isn't configured the app is not gated (keeps local dev working). */
  readonly isConfigured = !!this._client;

  constructor() {
    if (!this._client) {
      this.isReady.set(true);
      return;
    }
    this._client.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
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

  async signOut(): Promise<void> {
    await this._client?.auth.signOut();
  }
}
