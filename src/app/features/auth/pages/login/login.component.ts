import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { obtenerMensajeError } from '../../../../core/utils/error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="brand">
          <img src="images/logo-vertical.svg" alt="El Buen Sabor" class="login-logo" />
          <p>Sistema de gestión del restaurante</p>
        </div>

        <form (ngSubmit)="ingresar()" class="login-form">
          <div class="field">
            <label for="email">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              [(ngModel)]="email"
              placeholder="usuario@elbuensabor.com"
              autocomplete="username"
              required />
          </div>

          <div class="field">
            <label for="password">Contraseña</label>
            <div class="password-wrap">
              <input
                id="password"
                name="password"
                [type]="mostrarPassword ? 'text' : 'password'"
                [(ngModel)]="password"
                placeholder="••••••••"
                autocomplete="current-password"
                required />
              <button type="button" class="toggle-password" (click)="mostrarPassword = !mostrarPassword">
                <i class="pi" [class.pi-eye]="!mostrarPassword" [class.pi-eye-slash]="mostrarPassword"></i>
              </button>
            </div>
          </div>

          <div *ngIf="error" class="error-box">
            <i class="pi pi-exclamation-circle"></i>
            <span>{{ error }}</span>
          </div>

          <button type="submit" class="btn-login" [disabled]="cargando || !email || !password">
            <i class="pi" [class.pi-sign-in]="!cargando" [class.pi-spin]="cargando" [class.pi-spinner]="cargando"></i>
            <span>{{ cargando ? 'Ingresando...' : 'Ingresar' }}</span>
          </button>
        </form>

        <p class="footer">Acceso exclusivo para personal autorizado</p>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background:
        radial-gradient(circle at 12% 12%, rgba(217, 93, 57, 0.10), transparent 42%),
        radial-gradient(circle at 88% 88%, rgba(21, 128, 61, 0.08), transparent 42%),
        var(--app-bg);
      font-family: var(--app-font);
    }
    .login-card {
      width: 100%;
      max-width: 430px;
      background: var(--app-surface);
      border: 1px solid var(--app-border);
      border-radius: var(--app-radius);
      padding: 2.5rem;
      box-shadow: var(--app-shadow);
    }
    .brand { text-align: center; margin-bottom: 2rem; }
    .login-logo {
      height: 120px;
      width: auto;
      max-width: 100%;
      display: block;
      margin: 0 auto 0.75rem;
    }
    .brand p { margin: 0.4rem 0 0; color: var(--app-muted); font-size: 0.9rem; }
    .field { margin-bottom: 1.1rem; }
    .field label {
      display: block;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--app-muted);
      margin-bottom: 0.45rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .field input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.8rem 0.9rem;
      border: 1px solid var(--app-border);
      border-radius: 10px;
      font-size: 0.95rem;
      font-family: var(--app-font);
      background: var(--app-surface);
      color: var(--app-text);
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .field input:focus {
      outline: none;
      border-color: var(--app-accent);
      box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.14);
    }
    .password-wrap { position: relative; }
    .password-wrap input { padding-right: 2.75rem; }
    .toggle-password {
      position: absolute;
      right: 0.35rem;
      top: 50%;
      transform: translateY(-50%);
      width: 34px;
      height: 34px;
      border: none;
      background: transparent;
      color: var(--app-muted);
      cursor: pointer;
      border-radius: 8px;
    }
    .toggle-password:hover { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .error-box {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: var(--app-danger-soft);
      color: var(--app-danger);
      border: 1px solid #FECACA;
      border-radius: 10px;
      padding: 0.7rem 0.85rem;
      font-size: 0.85rem;
      margin-bottom: 1rem;
    }
    .btn-login {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.85rem;
      border: none;
      border-radius: 10px;
      background: var(--app-accent);
      color: #fff;
      font-size: 0.95rem;
      font-weight: 600;
      font-family: var(--app-font);
      cursor: pointer;
      transition: background 0.2s, transform 0.2s;
    }
    .btn-login:hover:not(:disabled) { background: var(--app-accent-hover); transform: translateY(-1px); }
    .btn-login:disabled { background: #E7E5E4; color: #A8A29E; cursor: not-allowed; }
    .footer {
      text-align: center;
      color: var(--app-muted);
      font-size: 0.75rem;
      margin: 1.5rem 0 0;
    }

    @media (max-width: 767px) {
      .login-page { padding: 1rem; }
      .login-card { padding: 1.75rem 1.25rem; max-width: 100%; }
      .brand h1 { font-size: 1.4rem; }
    }
  `]
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  cargando = false;
  error = '';
  mostrarPassword = false;

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigateByUrl(this.authService.homeUrl());
    }
  }

  ingresar(): void {
    if (!this.email || !this.password || this.cargando) {
      return;
    }

    this.cargando = true;
    this.error = '';

    this.authService.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        this.cargando = false;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destino = returnUrl && returnUrl !== '/login' ? returnUrl : this.authService.homeUrl();
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.cargando = false;
        this.error = obtenerMensajeError(err, 'No se pudo iniciar sesión. Verifica tus credenciales.');
        this.cdr.detectChanges();
      }
    });
  }
}
