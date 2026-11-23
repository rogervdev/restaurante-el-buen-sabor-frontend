import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, Rol } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly TOKEN_KEY = 'ebs_token';
  private readonly NOMBRE_KEY = 'ebs_nombre';
  private readonly EMAIL_KEY = 'ebs_email';
  private readonly ROL_KEY = 'ebs_rol';

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', credentials).pipe(
      tap((response) => this.guardarSesion(response))
    );
  }

  logout(): void {
    this.limpiarSesion();
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getNombre(): string {
    return localStorage.getItem(this.NOMBRE_KEY) ?? '';
  }

  getEmail(): string {
    return localStorage.getItem(this.EMAIL_KEY) ?? '';
  }

  getRol(): Rol | null {
    const rol = localStorage.getItem(this.ROL_KEY);
    return rol === 'ADMIN' || rol === 'CAJERA' ? rol : null;
  }

  isAdmin(): boolean {
    return this.getRol() === 'ADMIN';
  }

  isCajera(): boolean {
    return this.getRol() === 'CAJERA';
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    const payload = this.decodificarPayload(token);
    if (!payload) {
      return false;
    }

    if (typeof payload['exp'] === 'number' && payload['exp'] * 1000 <= Date.now()) {
      this.limpiarSesion();
      return false;
    }

    return true;
  }

  homeUrl(): string {
    return this.isAdmin() ? '/admin/catalogo' : '/cajera/pedidos';
  }

  private guardarSesion(response: LoginResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    localStorage.setItem(this.NOMBRE_KEY, response.nombre);
    localStorage.setItem(this.EMAIL_KEY, response.email);
    localStorage.setItem(this.ROL_KEY, response.rol);
  }

  private limpiarSesion(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.NOMBRE_KEY);
    localStorage.removeItem(this.EMAIL_KEY);
    localStorage.removeItem(this.ROL_KEY);
  }

  private decodificarPayload(token: string): Record<string, unknown> | null {
    try {
      const partes = token.split('.');
      if (partes.length < 2) {
        return null;
      }
      const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      const padding = (4 - (base64.length % 4)) % 4;
      const decoded = atob(base64 + '='.repeat(padding));
      return JSON.parse(decoded) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}
