import { Routes } from '@angular/router';
import { CajeraLayoutComponent } from './layouts/cajera-layout/cajera-layout.component';
import { PedidosComponent } from './features/cajera/pages/pedidos/pedidos.component';
import { LoginComponent } from './features/auth/pages/login/login.component';
import { authGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  // Login público
  {
    path: 'login',
    component: LoginComponent
  },

  // Zona autenticada (layout con menú por rol)
  {
    path: '',
    component: CajeraLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'cajera/pedidos',
        component: PedidosComponent,
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'CAJERA'] }
      },
      {
        path: 'cajera',
        redirectTo: 'cajera/pedidos',
        pathMatch: 'full'
      },
      {
        path: 'admin/catalogo',
        loadComponent: () => import('./features/admin/pages/admin-catalogo/admin-catalogo.component')
          .then(m => m.AdminCatalogoComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      },
      {
        path: 'admin/historial',
        loadComponent: () => import('./features/admin/pages/historial-pedidos/historial-pedidos.component')
          .then(m => m.HistorialPedidosComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'CAJERA'] }
      },
      {
        path: 'admin/usuarios',
        loadComponent: () => import('./features/admin/pages/usuarios/usuarios.component')
          .then(m => m.UsuariosComponent),
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] }
      }
    ]
  },

  // Redirecciones
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
