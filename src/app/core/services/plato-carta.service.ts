import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PlatoCarta {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  activo: boolean;
}

export interface PlatoCartaRequest {
  nombre: string;
  precio: number;
  stock: number;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class PlatoCartaService {
  private http = inject(HttpClient);
  private baseUrl = '/api/platos-carta';

  listar(): Observable<PlatoCarta[]> {
    return this.http.get<PlatoCarta[]>(this.baseUrl);
  }

  obtener(id: number): Observable<PlatoCarta> {
    return this.http.get<PlatoCarta>(`${this.baseUrl}/${id}`);
  }

  crear(plato: PlatoCartaRequest): Observable<PlatoCarta> {
    return this.http.post<PlatoCarta>(this.baseUrl, plato);
  }

  actualizar(id: number, plato: PlatoCartaRequest): Observable<PlatoCarta> {
    return this.http.put<PlatoCarta>(`${this.baseUrl}/${id}`, plato);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
