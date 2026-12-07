import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PedidoDetalleResponse, PedidoResponse } from '../../models/pedido.model';
import { numeroALetras } from '../../utils/numero-a-letras';

@Component({
  selector: 'app-comprobante-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './comprobante-modal.html',
  styleUrl: './comprobante-modal.css'
})
export class ComprobanteModalComponent {
  @Input() pedido: PedidoResponse | null = null;
  @Output() cerrar = new EventEmitter<void>();

  get esFactura(): boolean {
    return this.pedido?.tipoComprobante === 'FACTURA';
  }

  get esPorConsumo(): boolean {
    return this.pedido?.conceptoComprobante === 'POR_CONSUMO';
  }

  get tituloComprobante(): string {
    return this.esFactura ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA';
  }

  get serie(): string {
    return this.pedido?.serieCorrelativo || (this.esFactura ? 'F001-0000000' : 'B001-0000000');
  }

  get total(): number {
    return this.pedido?.total ?? 0;
  }

  get opGravada(): number {
    return this.total / 1.18;
  }

  get igv(): number {
    return this.total - this.opGravada;
  }

  get fecha(): string {
    const fecha = this.pedido?.fechaHora ? new Date(this.pedido.fechaHora) : new Date();
    return fecha.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  get hora(): string {
    const fecha = this.pedido?.fechaHora ? new Date(this.pedido.fechaHora) : new Date();
    return fecha.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  }

  get clienteNombre(): string {
    const nombre = this.pedido?.clienteNombre?.trim();
    if (!nombre || nombre.toLowerCase() === 'cliente general') {
      return 'CLIENTE GENERAL';
    }
    return nombre;
  }

  get clienteDocumento(): string {
    return this.pedido?.clienteDocumento || '';
  }

  get detalles(): PedidoDetalleResponse[] {
    return this.pedido?.detalles ?? [];
  }

  get montoEnLetras(): string {
    return numeroALetras(this.total);
  }

  get hashSimulado(): string {
    const base = `${this.serie}-${this.pedido?.fechaHora || ''}-${this.total}`;
    let hash = 0;
    for (let i = 0; i < base.length; i++) {
      hash = ((hash << 5) - hash + base.charCodeAt(i)) | 0;
    }
    return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  descripcion(detalle: PedidoDetalleResponse): string {
    if (detalle.nombrePlatoCarta) {
      return detalle.nombrePlatoCarta;
    }
    return detalle.nombreSegundo || detalle.nombrePresa || 'Menú';
  }

  imprimir(): void {
    window.print();
  }

  cerrarModal(): void {
    this.cerrar.emit();
  }
}
