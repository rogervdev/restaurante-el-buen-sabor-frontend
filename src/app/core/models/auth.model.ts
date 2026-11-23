export type Rol = 'ADMIN' | 'CAJERA';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  nombre: string;
  email: string;
  rol: Rol;
}

export interface UsuarioRequest {
  nombre: string;
  email: string;
  dni?: string;
  telefono?: string;
  direccion?: string;
  password?: string;
  rol: Rol;
}

export interface UsuarioResponse {
  id: number;
  nombre: string;
  email: string;
  dni?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  rol: Rol;
  activo: boolean;
}
