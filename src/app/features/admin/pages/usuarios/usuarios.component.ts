import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { UsuarioService } from '../../../../core/services/usuario.service';
import { Rol, UsuarioRequest, UsuarioResponse } from '../../../../core/models/auth.model';
import { obtenerMensajeError } from '../../../../core/utils/error.util';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ToastModule],
  providers: [MessageService],
  template: `
    <p-toast position="top-right"></p-toast>

    <div class="page">
      <header class="page-header">
        <div class="page-heading">
          <div class="heading-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div>
            <h1 class="title">Gestión de Personal</h1>
            <p class="subtitle">Administra las cuentas de acceso al sistema</p>
          </div>
        </div>

        <button type="button" class="btn-primary" (click)="abrirModalNuevo()">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 5v14"></path>
            <path d="M5 12h14"></path>
          </svg>
          <span>Nuevo usuario</span>
        </button>
      </header>

      <section class="table-card">
        <div class="table-toolbar">
          <div class="table-title-block">
            <h2 class="section-title">Personal registrado</h2>
            <span class="count">{{ usuariosFiltrados.length }} de {{ usuarios.length }} usuario(s)</span>
          </div>

          <div class="search-box">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.3-4.3"></path>
            </svg>
            <input
              type="search"
              name="busqueda"
              [(ngModel)]="busqueda"
              autocomplete="off"
              placeholder="Buscar por nombre, DNI o correo..." />
          </div>
        </div>

        <div class="table-wrapper">
          <table class="simple-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>DNI</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Dirección</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let usuario of usuariosFiltrados">
                <td><strong>{{ usuario.nombre }}</strong></td>
                <td class="dni-cell">{{ usuario.dni || '—' }}</td>
                <td class="email-cell">{{ usuario.email }}</td>
                <td class="phone-cell">{{ usuario.telefono || '—' }}</td>
                <td class="direccion-cell">{{ usuario.direccion || '—' }}</td>
                <td>
                  <span class="role-badge" [class.role-admin]="usuario.rol === 'ADMIN'" [class.role-cajera]="usuario.rol === 'CAJERA'">
                    {{ usuario.rol === 'ADMIN' ? 'Admin' : 'Cajera' }}
                  </span>
                </td>
                <td>
                  <span class="badge" [class.badge-success]="usuario.activo" [class.badge-danger]="!usuario.activo">
                    {{ usuario.activo ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                <td class="actions-cell">
                  <button type="button" class="btn-action btn-edit" (click)="editar(usuario)">
                    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M12 20h9"></path>
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
                    </svg>
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    class="btn-action"
                    [class.btn-deactivate]="usuario.activo"
                    [class.btn-activate]="!usuario.activo"
                    (click)="cambiarEstado(usuario)">
                    <svg *ngIf="usuario.activo" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10"></circle>
                      <path d="m4.9 4.9 14.2 14.2"></path>
                    </svg>
                    <svg *ngIf="!usuario.activo" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5"></path>
                    </svg>
                    <span>{{ usuario.activo ? 'Desactivar' : 'Activar' }}</span>
                  </button>
                </td>
              </tr>

              <tr *ngIf="!cargando && usuariosFiltrados.length === 0">
                <td colspan="8" class="empty-row">
                  {{ busqueda ? 'No se encontraron coincidencias con la búsqueda' : 'No hay usuarios registrados' }}
                </td>
              </tr>
              <tr *ngIf="cargando">
                <td colspan="8" class="empty-row">Cargando usuarios...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <p-dialog
      [(visible)]="modalVisible"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      position="center"
      [style]="{ width: '680px', maxWidth: '95vw' }"
      [header]="editandoId ? 'Editar usuario' : 'Nuevo usuario'"
      (onHide)="onModalHide()">

      <form autocomplete="off" (ngSubmit)="guardar()" class="modal-form">
        <div class="form-grid">
          <div class="field field-full">
            <label>Nombre completo *</label>
            <input
              type="text"
              name="nombre"
              [(ngModel)]="form.nombre"
              class="input"
              autocomplete="off"
              placeholder="Ej: María López" />
          </div>

          <div class="field">
            <label>DNI</label>
            <input
              type="text"
              name="dni"
              [ngModel]="form.dni"
              (ngModelChange)="onDniChange($event)"
              class="input dni-input"
              inputmode="numeric"
              maxlength="8"
              pattern="[0-9]{8}"
              autocomplete="off"
              placeholder="Ej: 71234567" />
          </div>

          <div class="field">
            <label>Teléfono</label>
            <input
              type="tel"
              name="telefono"
              [(ngModel)]="form.telefono"
              class="input"
              inputmode="tel"
              maxlength="15"
              autocomplete="off"
              placeholder="Ej: 987654321" />
          </div>

          <div class="field">
            <label>Correo electrónico *</label>
            <input
              type="email"
              name="email"
              [(ngModel)]="form.email"
              class="input"
              autocomplete="off"
              placeholder="Ej: maria@elbuensabor.com" />
          </div>

          <div class="field">
            <label>Rol *</label>
            <select name="rol" [(ngModel)]="form.rol" class="input">
              <option value="CAJERA">Cajera</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </div>

          <div class="field field-full">
            <label>Dirección</label>
            <input
              type="text"
              name="direccion"
              [(ngModel)]="form.direccion"
              class="input"
              maxlength="150"
              autocomplete="off"
              placeholder="Ej: Av. Universitaria 1234, SMP" />
          </div>

          <div class="field field-full">
            <label>
              Contraseña <span *ngIf="editandoId" class="hint">(dejar vacío para conservar)</span>
              <span *ngIf="!editandoId">*</span>
            </label>
            <input
              type="password"
              name="password"
              [(ngModel)]="form.password"
              class="input"
              autocomplete="new-password"
              placeholder="Mínimo 6 caracteres" />
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" (click)="cerrarModal()">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="guardando">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5"></path>
            </svg>
            <span>{{ guardando ? 'Guardando...' : (editandoId ? 'Actualizar usuario' : 'Crear usuario') }}</span>
          </button>
        </div>
      </form>
    </p-dialog>
  `,
  styles: [`
    :host { display: block; font-family: var(--app-font); }

    .page { max-width: 1500px; margin: 0 auto; padding: 2rem; color: #0f172a; }
    .page-header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.75rem; flex-wrap: wrap; }
    .page-heading { display: flex; align-items: center; gap: 0.9rem; }
    .heading-icon {
      width: 46px;
      height: 46px;
      border-radius: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f0fdf4;
      color: #16a34a;
      border: 1px solid #bbf7d0;
      flex-shrink: 0;
    }
    .heading-icon svg { width: 23px; height: 23px; }
    .title { font-size: 1.7rem; font-weight: 700; margin: 0 0 0.2rem 0; letter-spacing: -0.02em; }
    .subtitle { font-size: 0.9rem; color: #64748b; margin: 0; }

    .table-card {
      width: 100%;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 1.5rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      box-sizing: border-box;
    }
    .table-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.25rem; flex-wrap: wrap; }
    .table-title-block { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .section-title { font-size: 1.15rem; font-weight: 600; margin: 0; }
    .count { font-size: 0.78rem; color: #64748b; background: #f1f5f9; padding: 0.25rem 0.6rem; border-radius: 999px; white-space: nowrap; }

    .search-box { position: relative; width: 320px; max-width: 100%; }
    .search-box input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.65rem 0.85rem 0.65rem 2.35rem;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      font-size: 0.88rem;
      color: #0f172a;
      background: #fff;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .search-box input:focus { outline: none; border-color: #16a34a; box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12); }
    .search-icon { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: #94a3b8; pointer-events: none; }

    .table-wrapper { overflow-x: auto; }
    .simple-table { width: 100%; min-width: 1000px; border-collapse: collapse; }
    .simple-table th { background: #fafafa; padding: 0.9rem; text-align: left; font-size: 0.72rem; font-weight: 600; color: #64748b; text-transform: uppercase; border-bottom: 2px solid #e5e5e5; white-space: nowrap; }
    .simple-table td { padding: 0.9rem; border-bottom: 1px solid #f0f0f0; font-size: 0.88rem; vertical-align: middle; }
    .simple-table tr:hover { background: #fafafa; }
    .email-cell { color: #64748b; }
    .phone-cell { color: #334155; white-space: nowrap; }
    .dni-cell { color: #334155; font-variant-numeric: tabular-nums; letter-spacing: 0.04em; white-space: nowrap; }
    .direccion-cell { color: #64748b; font-size: 0.84rem; line-height: 1.35; max-width: 240px; white-space: normal; word-break: break-word; }
    .empty-row { text-align: center; padding: 2rem !important; color: #94a3b8; }

    .badge { padding: 0.3rem 0.7rem; border-radius: 999px; font-size: 0.72rem; font-weight: 600; display: inline-block; }
    .badge-success { background: #f0fdf4; color: #16a34a; }
    .badge-danger { background: #fef2f2; color: #dc2626; }
    .role-badge { padding: 0.3rem 0.7rem; border-radius: 6px; font-size: 0.72rem; font-weight: 600; white-space: nowrap; }
    .role-admin { background: #fef3c7; color: #92400e; }
    .role-cajera { background: #dbeafe; color: #1d4ed8; }

    .actions-cell { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .btn-action {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      border: none;
      padding: 0.45rem 0.7rem;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.78rem;
      font-weight: 500;
      font-family: var(--app-font);
      white-space: nowrap;
    }
    .btn-action .icon { width: 14px; height: 14px; }
    .btn-edit { background: #fef3c7; color: #92400e; }
    .btn-edit:hover { background: #fde68a; }
    .btn-deactivate { background: #fee2e2; color: #991b1b; }
    .btn-deactivate:hover { background: #fecaca; }
    .btn-activate { background: #dcfce7; color: #166534; }
    .btn-activate:hover { background: #bbf7d0; }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.45rem;
      background: #111827;
      color: #fff;
      border: none;
      padding: 0.7rem 1.2rem;
      border-radius: 9px;
      cursor: pointer;
      font-weight: 600;
      font-size: 0.88rem;
      font-family: var(--app-font);
      transition: background 0.2s;
    }
    .btn-primary:hover:not(:disabled) { background: #000; }
    .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-primary .icon { width: 16px; height: 16px; }
    .btn-secondary {
      background: #f1f5f9;
      color: #475569;
      border: none;
      padding: 0.7rem 1.2rem;
      border-radius: 9px;
      cursor: pointer;
      font-weight: 600;
      font-size: 0.88rem;
      font-family: var(--app-font);
    }
    .btn-secondary:hover { background: #e2e8f0; }

    .modal-form { padding-top: 0.25rem; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.38rem; }
    .field-full { grid-column: 1 / -1; }
    .field label { font-size: 0.76rem; font-weight: 600; color: #334155; text-transform: uppercase; letter-spacing: 0.04em; }
    .hint { text-transform: none; letter-spacing: 0; font-weight: 400; color: #94a3b8; font-size: 0.72rem; }
    .input {
      width: 100%;
      box-sizing: border-box;
      padding: 0.66rem 0.8rem;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      font-size: 0.92rem;
      font-family: var(--app-font);
      background: #fff;
      color: #0f172a;
    }
    .input:focus { outline: none; border-color: #16a34a; box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12); }
    .dni-input { font-variant-numeric: tabular-nums; letter-spacing: 0.08em; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; }

    @media (max-width: 767px) {
      .page { padding: 1rem; max-width: 100%; }
      .page-header { flex-direction: column; align-items: stretch; }
      .page-header .btn-primary { width: 100%; justify-content: center; }
      .table-toolbar { flex-direction: column; align-items: stretch; }
      .table-card { padding: 1rem; }
      .table-wrapper { width: 100%; overflow-x: auto; }
      .simple-table { min-width: 900px; }
      .form-grid { grid-template-columns: 1fr; }
      .field-full { grid-column: auto; }
      .modal-actions { flex-direction: column-reverse; }
      .modal-actions .btn-primary, .modal-actions .btn-secondary { width: 100%; justify-content: center; }
      .search-box { width: 100%; }
    }

    /* ═══════════════════════════════════════════════════════════ */
    /* WARM RESTAURANT THEME OVERRIDES */
    /* ═══════════════════════════════════════════════════════════ */
    .page { color: var(--app-text); }
    .heading-icon { background: var(--app-accent-soft); color: var(--app-accent); border-color: #FED7AA; }
    .title { color: var(--app-text); }
    .subtitle { color: var(--app-muted); }
    .table-card { border-color: var(--app-border); border-radius: var(--app-radius-sm); box-shadow: var(--app-shadow); }
    .section-title { color: var(--app-text); }
    .count { background: #F5F5F4; color: var(--app-muted); }
    .search-box input { border-color: var(--app-border); }
    .search-box input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.12); }
    .search-icon { color: var(--app-muted); }
    .simple-table th { background: #F5F5F4; color: var(--app-muted); border-bottom-color: var(--app-border); }
    .simple-table td { border-bottom-color: #F5F5F4; }
    .simple-table tr:hover { background: #FDFCFB; }
    .email-cell { color: var(--app-muted); }
    .badge-success { background: var(--app-success-soft); color: var(--app-success); }
    .badge-danger { background: var(--app-danger-soft); color: var(--app-danger); }
    .role-admin { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .role-cajera { background: var(--app-success-soft); color: var(--app-success); }
    .btn-primary { background: var(--app-accent); }
    .btn-primary:hover:not(:disabled) { background: var(--app-accent-hover); }
    .btn-secondary { background: #F5F5F4; color: var(--app-muted); }
    .btn-secondary:hover { background: #E7E5E4; }
    .btn-edit { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .btn-edit:hover { background: #FFEDD5; }
    .btn-deactivate { background: var(--app-danger-soft); color: var(--app-danger); }
    .btn-deactivate:hover { background: #FEE2E2; }
    .btn-activate { background: var(--app-success-soft); color: var(--app-success); }
    .btn-activate:hover { background: #DCFCE7; }
    .field label { color: var(--app-text); }
    .input { border-color: var(--app-border); color: var(--app-text); }
    .input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.12); }
    .hint { color: var(--app-muted); }
    .modal-actions { border-top-color: #F5F5F4; }
  `]
})
export class UsuariosComponent implements OnInit {
  private usuarioService = inject(UsuarioService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);

  usuarios: UsuarioResponse[] = [];
  cargando = false;
  guardando = false;
  editandoId: number | null = null;
  modalVisible = false;
  busqueda = '';

  form: UsuarioRequest = this.formularioVacio();

  get usuariosFiltrados(): UsuarioResponse[] {
    const q = this.busqueda.trim().toLowerCase();
    if (!q) {
      return this.usuarios;
    }
    return this.usuarios.filter((usuario) =>
      usuario.nombre.toLowerCase().includes(q) ||
      (usuario.dni ?? '').toLowerCase().includes(q) ||
      usuario.email.toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.resetForm();
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.usuarioService.listar().subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo cargar el personal') });
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalNuevo(): void {
    this.editandoId = null;
    this.resetForm();
    this.modalVisible = true;
  }

  editar(usuario: UsuarioResponse): void {
    this.editandoId = usuario.id;
    this.form = {
      nombre: usuario.nombre,
      email: usuario.email,
      dni: usuario.dni ?? '',
      telefono: usuario.telefono ?? '',
      direccion: usuario.direccion ?? '',
      password: '',
      rol: usuario.rol
    };
    this.modalVisible = true;
  }

  cerrarModal(): void {
    this.modalVisible = false;
  }

  onModalHide(): void {
    this.editandoId = null;
    this.resetForm();
  }

  onDniChange(valor: string): void {
    this.form.dni = (valor || '').replace(/\D/g, '').slice(0, 8);
  }

  guardar(): void {
    const nombre = this.form.nombre.trim();
    const email = this.form.email.trim();
    const dni = (this.form.dni || '').trim();
    const telefono = (this.form.telefono || '').trim();
    const direccion = (this.form.direccion || '').trim();
    const password = (this.form.password || '').trim();

    if (!nombre || !email) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Nombre y correo son obligatorios' });
      return;
    }

    if (dni && !/^\d{8}$/.test(dni)) {
      this.messageService.add({ severity: 'warn', summary: 'DNI inválido', detail: 'El DNI debe tener exactamente 8 dígitos numéricos' });
      return;
    }

    if (!this.editandoId && !password) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'La contraseña es obligatoria al crear un usuario' });
      return;
    }

    if (password && password.length < 6) {
      this.messageService.add({ severity: 'warn', summary: 'Contraseña inválida', detail: 'La contraseña debe tener al menos 6 caracteres' });
      return;
    }

    this.guardando = true;
    const payload: UsuarioRequest = {
      nombre,
      email,
      dni: dni || undefined,
      telefono: telefono || undefined,
      direccion: direccion || undefined,
      rol: this.form.rol as Rol,
      password: password || undefined
    };

    const accion = this.editandoId
      ? this.usuarioService.actualizar(this.editandoId, payload)
      : this.usuarioService.crear(payload);

    accion.subscribe({
      next: () => {
        this.guardando = false;
        this.messageService.add({
          severity: 'success',
          summary: '¡Éxito!',
          detail: this.editandoId ? 'Usuario actualizado' : 'Usuario creado'
        });
        this.modalVisible = false;
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudo guardar el usuario')
        });
        this.cdr.detectChanges();
      }
    });
  }

  cambiarEstado(usuario: UsuarioResponse): void {
    this.usuarioService.cambiarEstado(usuario.id).subscribe({
      next: (actualizado) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Estado actualizado',
          detail: `${actualizado.nombre} ahora está ${actualizado.activo ? 'activo' : 'inactivo'}`
        });
        this.cargar();
      },
      error: (err) => this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: obtenerMensajeError(err, 'No se pudo cambiar el estado')
      })
    });
  }

  private resetForm(): void {
    this.form = this.formularioVacio();
  }

  private formularioVacio(): UsuarioRequest {
    return {
      nombre: '',
      email: '',
      dni: '',
      telefono: '',
      direccion: '',
      password: '',
      rol: 'CAJERA'
    };
  }
}
