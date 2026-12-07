import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-cajera-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './cajera-layout.html',
  styleUrl: './cajera-layout.css'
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
