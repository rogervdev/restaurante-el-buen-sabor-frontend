import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PedidoService } from '../../../../core/services/pedido.service'; //  AJUSTA ESTA RUTA A TU SERVICIO REAL
import { PedidoResponse } from '../../../../shared/models/pedido.model';   //  AJUSTA ESTA RUTA A TUS MODELOS
import { AuthService } from '../../../../core/services/auth.service';
import { AppIconComponent } from '../../../../shared/components/app-icon/app-icon';
import { obtenerMensajeError } from '../../../../core/utils/error.util';
import { ComprobanteModalComponent } from '../../../../shared/components/comprobante-modal/comprobante-modal';

@Component({
  selector: 'app-historial-pedidos',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule,
    AppIconComponent,
    ComprobanteModalComponent
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './historial-pedidos.html',
  styleUrl: './historial-pedidos.css'
})

export class HistorialPedidosComponent implements OnInit {
  private pedidoService = inject(PedidoService);
  private messageService = inject(MessageService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  auth = inject(AuthService);

  pedidos: PedidoResponse[] = [];
  pedidosFiltrados: PedidoResponse[] = [];
  filtroEstado: string = 'TODOS';
  estados = ['TODOS', 'PENDIENTE', 'EN_COCINA', 'LISTO', 'ENTREGADO', 'ANULADO'];
  
  modalDetalleVisible = false;
  pedidoSeleccionado: PedidoResponse | null = null;

  pedidoComprobante: PedidoResponse | null = null;
  modalComprobanteVisible = false;

  ngOnInit() {
    this.cargarPedidos();
  }

  get fechaHoy(): string {
    const fecha = new Date().toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return fecha.charAt(0).toUpperCase() + fecha.slice(1);
  }

  get totalVentas(): number {
    return this.pedidos.filter(p => p.estado !== 'ANULADO').reduce((sum, p) => sum + p.total, 0);
  }

  get pedidosPendientes(): number {
    return this.pedidos.filter(p => p.estado === 'PENDIENTE').length;
  }

  get pedidosEnProceso(): number {
    return this.pedidos.filter(p => p.estado === 'PENDIENTE' || p.estado === 'EN_COCINA').length;
  }

  get pedidosEntregados(): number {
    return this.pedidos.filter(p => p.estado === 'ENTREGADO').length;
  }

  contarEstado(estado: string): number {
    return estado === 'TODOS' ? this.pedidos.length : this.pedidos.filter(p => p.estado === estado).length;
  }

  etiquetaEstado(estado: string): string {
    switch (estado) {
      case 'TODOS': return 'Todos';
      case 'PENDIENTE': return 'Pendiente';
      case 'EN_COCINA': return 'En cocina';
      case 'LISTO': return 'Listo';
      case 'ENTREGADO': return 'Entregado';
      case 'ANULADO': return 'Anulado';
      default: return estado;
    }
  }

  cargarPedidos() {
    this.pedidoService.getPedidosDelDia().subscribe({
      next: (pedidos) => {
        this.pedidos = pedidos;
        this.aplicarFiltro(this.filtroEstado);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar los pedidos') });
        this.cdr.detectChanges();
      }
    });
  }

  aplicarFiltro(estado: string) {
    this.filtroEstado = estado;
    this.pedidosFiltrados = estado === 'TODOS' ? this.pedidos : this.pedidos.filter(p => p.estado === estado);
  }

  getEstadoClass(estado: string): string {
    return 'badge-' + estado.toLowerCase();
  }

  getSiguienteEstado(estado: string): string {
    const flujo: { [key: string]: string } = { 'PENDIENTE': 'EN_COCINA', 'EN_COCINA': 'LISTO', 'LISTO': 'ENTREGADO' };
    return flujo[estado] || '';
  }

  verDetalle(pedido: PedidoResponse) {
    this.pedidoSeleccionado = pedido;
    this.modalDetalleVisible = true;
  }

  verComprobante(pedido: PedidoResponse) {
    this.pedidoComprobante = pedido;
    this.modalComprobanteVisible = true;
  }

  avanzarEstado(pedido: PedidoResponse) {
    const siguiente = this.getSiguienteEstado(pedido.estado);
    if (!siguiente) return;

    this.confirmationService.confirm({
      message: `¿Mover pedido #${pedido.id} a "${siguiente}"?`,
      header: 'Cambiar Estado',
      icon: 'pi pi-arrow-right',
      acceptLabel: 'Sí, avanzar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.pedidoService.cambiarEstado(pedido.id, siguiente).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Estado actualizado', detail: `Pedido #${pedido.id} → ${siguiente}` });
            this.cargarPedidos();
          },
          error: (err) => this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo cambiar el estado') })
        });
      }
    });
  }

  confirmarAnular(pedido: PedidoResponse) {
    this.confirmationService.confirm({
      message: `¿Estás seguro de anular el pedido #${pedido.id}?\n\nEsta acción devolverá el stock de los productos.`,
      header: 'Anular Pedido',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, anular',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.pedidoService.anularPedido(pedido.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Pedido anulado', detail: `Pedido #${pedido.id} anulado y stock devuelto` });
            this.cargarPedidos();
          },
          error: (err) => this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo anular el pedido') })
        });
      }
    });
  }
}