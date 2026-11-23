import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();
  const esApi = request.url.startsWith('/api');
  const esLogin = request.url.includes('/api/auth/login');

  const peticion = token && esApi && !esLogin
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      // Un 401 en el login son credenciales incorrectas: debe llegar intacto
      // al componente para mostrar el mensaje, sin cerrar sesión ni redirigir.
      // Un 401 en cualquier otra ruta protegida implica token expirado/inválido.
      if (error.status === 401 && !esLogin) {
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
