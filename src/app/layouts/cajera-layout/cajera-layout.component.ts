import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MenubarModule } from 'primeng/menubar';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-cajera-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, MenubarModule],
  template: `
    <div class="layout-shell">
      <p-menubar [model]="menuItems" class="topbar">
        <ng-template #start>
          <a routerLink="/" class="brand" aria-label="El Buen Sabor - Inicio">
            <img src="images/logo-horizontal.svg" alt="El Buen Sabor" class="brand-logo" />
          </a>
        </ng-template>

        <ng-template #end>
          <div class="session-block">
            <div
              class="avatar"
              [class.avatar-admin]="esAdmin"
              [class.avatar-cajera]="esCajera"
              [attr.aria-label]="'Sesión de ' + nombre">
              {{ iniciales }}
            </div>

            <div class="user-meta">
              <span class="user-name">{{ nombre }}</span>
              <span class="role-badge" [class.role-admin]="esAdmin" [class.role-cajera]="esCajera">
                {{ rolLabel }}
              </span>
            </div>

            <button type="button" class="logout-btn" (click)="cerrarSesion()" title="Cerrar sesión">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>Cerrar sesión</span>
            </button>
          </div>
        </ng-template>
      </p-menubar>

      <main class="content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    :host { display: block; font-family: var(--app-font); }
    .layout-shell { min-height: 100vh; max-width: 100%; overflow-x: hidden; background: var(--app-bg); }
    .topbar {
      border-bottom: 1px solid var(--app-border);
      background: var(--app-surface);
      box-shadow: 0 1px 0 rgba(28, 25, 23, 0.02);
    }
    .brand { display: flex; align-items: center; margin-left: 0.5rem; text-decoration: none; }
    .brand-logo { height: 36px; width: auto; display: block; }

    .session-block { display: flex; align-items: center; gap: 0.75rem; margin-right: 0.5rem; }
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.78rem;
      font-weight: 700;
      color: #fff;
      letter-spacing: 0.03em;
      flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(28, 25, 23, 0.16);
    }
    .avatar-admin { background: linear-gradient(135deg, #E07A5F, #C2410C); }
    .avatar-cajera { background: linear-gradient(135deg, #4D7C4A, #15803D); }

    .user-meta { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.2; }
    .user-name { font-size: 0.85rem; font-weight: 600; color: var(--app-text); }
    .role-badge {
      margin-top: 0.15rem;
      font-size: 0.62rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 0.1rem 0.45rem;
      border-radius: 999px;
    }
    .role-admin { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .role-cajera { background: var(--app-success-soft); color: var(--app-success); }

    .logout-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--app-border);
      border-radius: 10px;
      background: var(--app-surface);
      color: var(--app-muted);
      font-size: 0.8rem;
      font-weight: 600;
      font-family: var(--app-font);
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s, color 0.2s;
    }
    .logout-btn:hover { background: var(--app-accent-soft); border-color: #FED7AA; color: var(--app-accent-hover); }
    .logout-btn svg { width: 16px; height: 16px; }

    .content { padding: 0; max-width: 100%; overflow-x: hidden; }

    @media (max-width: 640px) {
      .brand-logo { height: 30px; }
      .user-meta { display: none; }
      .logout-btn span { display: none; }
      .logout-btn { padding: 0.5rem; }
    }
  `]
})
export class CajeraLayoutComponent {
  private authService = inject(AuthService);

  menuItems: any[] = [];
  nombre = '';
  rolLabel = '';
  iniciales = '';
  esAdmin = false;
  esCajera = false;

  constructor() {
    this.esAdmin = this.authService.isAdmin();
    this.esCajera = this.authService.isCajera();
    this.nombre = this.authService.getNombre();
    this.rolLabel = this.esAdmin ? 'Admin' : 'Cajera';
    this.iniciales = this.generarIniciales(this.nombre);
    this.construirMenu();
  }

  cerrarSesion(): void {
    this.authService.logout();
  }

  private generarIniciales(nombre: string): string {
    const partes = (nombre || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    if (partes.length === 1) {
      return partes[0].substring(0, 2).toUpperCase();
    }
    return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
  }

  private construirMenu(): void {
    this.menuItems = [
      {
        label: 'Pedidos',
        icon: 'pi pi-shopping-cart',
        routerLink: '/cajera/pedidos',
        routerLinkActiveOptions: { exact: true }
      },
      {
        label: 'Historial',
        icon: 'pi pi-history',
        routerLink: '/admin/historial'
      }
    ];

    if (this.esAdmin) {
      this.menuItems.push(
        {
          label: 'Catálogo',
          icon: 'pi pi-box',
          routerLink: '/admin/catalogo'
        },
        {
          label: 'Personal',
          icon: 'pi pi-users',
          routerLink: '/admin/usuarios'
        }
      );
    }
  }
}
