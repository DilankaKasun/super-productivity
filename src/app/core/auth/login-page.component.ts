import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'login-page',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card" (ngSubmit)="submit()">
      <h1>{{ isSignUp() ? 'Create account' : 'Sign in' }}</h1>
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
        display: flex;
        min-height: 100vh;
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
      .msg {
        margin: 0;
        color: #d32f2f;
      }
    `,
  ],
})
export class LoginPageComponent {
  private _auth = inject(AuthService);
  private _router = inject(Router);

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
