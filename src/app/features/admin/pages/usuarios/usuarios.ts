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
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css'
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

  iniciales(nombre: string): string {
    const partes = (nombre || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    if (partes.length === 1) {
      return partes[0].substring(0, 2).toUpperCase();
    }
    return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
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
