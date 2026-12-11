import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Provider } from '@supabase/supabase-js';
import { AuthService } from './auth.service';

@Component({
  selector: 'login-page',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card" (ngSubmit)="submit()">
      <h1>{{ isSignUp() ? 'Create account' : 'Sign in' }}</h1>
      @for (p of providers; track p.id) {
        <button
          type="button"
          class="provider"
          [disabled]="busy()"
          (click)="signInWith(p.id)"
        >
          Continue with {{ p.label }}
        </button>
      }
      <div class="divider"><span>or use email</span></div>
      <input
        type="email"
        name="email"
        placeholder="Email"
        autocomplete="email"
        required
        [(ngModel)]="email"
      />
      <input
        type="password"
        name="password"
        placeholder="Password"
        autocomplete="current-password"
        required
        minlength="6"
        [(ngModel)]="password"
      />
      @if (message()) {
        <p class="msg">{{ message() }}</p>
      }
      <button type="submit" [disabled]="busy()">
        {{ isSignUp() ? 'Sign up' : 'Sign in' }}
      </button>
      <a href="#" (click)="toggle($event)">
        {{ isSignUp() ? 'Have an account? Sign in' : 'No account? Sign up' }}
      </a>
    </form>
  `,
  styles: [
    `
      :host {
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: var(--bg, #f5f5f5);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 320px;
        padding: 24px;
        border-radius: 8px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
      }
      input,
      button {
        padding: 10px;
        font-size: 16px;
      }
      .provider {
        background: #fff;
        border: 1px solid #ccc;
        border-radius: 4px;
        cursor: pointer;
      }
      .divider {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #888;
        font-size: 13px;
      }
      .divider::before,
      .divider::after {
        content: '';
        flex: 1;
        border-top: 1px solid #ddd;
      }
      .msg {
        margin: 0;
        color: #d32f2f;
      }
    `,
  ],
})
export class LoginPageComponent implements OnInit {
  private _auth = inject(AuthService);
  private _router = inject(Router);
  private _el = inject(ElementRef<HTMLElement>);

  // Each one must also be enabled in Supabase → Authentication → Sign In / Providers.
  readonly providers: { id: Provider; label: string }[] = [
    { id: 'google', label: 'Google' },
    { id: 'github', label: 'GitHub' },
    { id: 'azure', label: 'Microsoft' },
  ];

  async signInWith(provider: Provider): Promise<void> {
    this.busy.set(true);
    this.message.set('');
    const err = await this._auth.signInWithProvider(provider);
    // On success the browser is already leaving for the provider's page.
    if (err) {
      this.busy.set(false);
      this.message.set(err);
    }
  }

  ngOnInit(): void {
    const oauthErr = this._auth.oauthError();
    if (oauthErr) this.message.set(oauthErr);
    // Re-parent onto <body> so the fixed overlay covers the sidebar/header too
    // (an ancestor in the app shell creates its own containing block).
    document.body.appendChild(this._el.nativeElement);
  }

  email = '';
  password = '';
  isSignUp = signal(false);
  busy = signal(false);
  message = signal('');

  toggle(ev: Event): void {
    ev.preventDefault();
    this.isSignUp.update((v) => !v);
    this.message.set('');
  }

  async submit(): Promise<void> {
    this.busy.set(true);
    this.message.set('');
    const err = this.isSignUp()
      ? await this._auth.signUp(this.email, this.password)
      : await this._auth.signIn(this.email, this.password);
    this.busy.set(false);
    if (err) {
      this.message.set(err);
    } else {
      this._router.navigateByUrl('/');
    }
  }
}
