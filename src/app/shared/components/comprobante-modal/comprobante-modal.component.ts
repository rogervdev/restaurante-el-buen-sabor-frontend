import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PedidoDetalleResponse, PedidoResponse } from '../../models/pedido.model';
import { numeroALetras } from '../../utils/numero-a-letras';

@Component({
  selector: 'app-comprobante-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="comprobante-overlay" role="dialog" aria-modal="true" (click)="cerrarModal()">
      <div class="comprobante-wrapper" (click)="$event.stopPropagation()">
        <div class="ticket" id="ticket-print">
          <img src="images/logo-horizontal.svg" alt="El Buen Sabor" class="ticket-logo" />
          <div class="ticket-company">EL BUEN SABOR S.A.C.</div>
          <div class="ticket-center">R.U.C.: 20123456789</div>
          <div class="ticket-center">Av. Universitaria 1234, Lima - Perú</div>
          <div class="ticket-center">Tel: (01) 555-1234</div>
          <div class="ticket-center">ventas@elbuensabor.com</div>

          <div class="ticket-dashes">- - - - - - - - - - - - - - - -</div>
          <div class="ticket-type">{{ tituloComprobante }}</div>
          <div class="ticket-serie">{{ serie }}</div>
          <div class="ticket-dashes">- - - - - - - - - - - - - - - -</div>

          <div class="ticket-row ticket-meta">
            <span>Fecha: {{ fecha }}</span>
            <span>Hora: {{ hora }}</span>
          </div>

          <div class="ticket-client">
            <div><strong>CLIENTE:</strong> {{ clienteNombre }}</div>
            <div *ngIf="clienteDocumento">
              <strong>{{ esFactura ? 'R.U.C.:' : 'DNI:' }}</strong> {{ clienteDocumento }}
            </div>
          </div>

          <div class="ticket-dashes">- - - - - - - - - - - - - - - -</div>

          <table class="ticket-table">
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Cant</th>
                <th>P. Unit.</th>
                <th>P. Total</th>
              </tr>
            </thead>
            <tbody>
              <ng-container *ngIf="esPorConsumo; else detallado">
                <tr>
                  <td>Por consumo</td>
                  <td class="num">1.00</td>
                  <td class="num">S/ {{ total.toFixed(2) }}</td>
                  <td class="num">S/ {{ total.toFixed(2) }}</td>
                </tr>
              </ng-container>

              <ng-template #detallado>
                <tr *ngFor="let detalle of detalles">
                  <td>{{ descripcion(detalle) }}</td>
                  <td class="num">{{ (detalle.cantidad || 0).toFixed(2) }}</td>
                  <td class="num">S/ {{ (detalle.precioUnitario || 0).toFixed(2) }}</td>
                  <td class="num">S/ {{ ((detalle.precioUnitario || 0) * (detalle.cantidad || 0)).toFixed(2) }}</td>
                </tr>
                <tr *ngIf="(pedido?.costoDescartable || 0) > 0">
                  <td>Envase descartable</td>
                  <td class="num">1.00</td>
                  <td class="num">S/ {{ (pedido?.costoDescartable || 0).toFixed(2) }}</td>
                  <td class="num">S/ {{ (pedido?.costoDescartable || 0).toFixed(2) }}</td>
                </tr>
                <tr *ngIf="(pedido?.costoDelivery || 0) > 0">
                  <td>Delivery</td>
                  <td class="num">1.00</td>
                  <td class="num">S/ {{ (pedido?.costoDelivery || 0).toFixed(2) }}</td>
                  <td class="num">S/ {{ (pedido?.costoDelivery || 0).toFixed(2) }}</td>
                </tr>
              </ng-template>
            </tbody>
          </table>

          <div class="ticket-dashes">- - - - - - - - - - - - - - - -</div>

          <div class="ticket-total-row">
            <span>OP. GRAVADA:</span>
            <span>S/ {{ opGravada.toFixed(2) }}</span>
          </div>
          <div class="ticket-total-row">
            <span>IGV (18%):</span>
            <span>S/ {{ igv.toFixed(2) }}</span>
          </div>
          <div class="ticket-total-row ticket-total-final">
            <span>TOTAL:</span>
            <span>S/ {{ total.toFixed(2) }}</span>
          </div>

          <div class="ticket-solid-line"></div>
          <div class="ticket-amount-words">Son: {{ montoEnLetras }}</div>
          <div class="ticket-solid-line"></div>

          <div class="ticket-hash">HASH: {{ hashSimulado }}</div>
          <div class="ticket-footer">
            Representación impresa de la {{ esFactura ? 'factura' : 'boleta' }} electrónica
          </div>
          <div class="ticket-thanks">¡Gracias por su compra!</div>
        </div>

        <div class="ticket-actions no-print">
          <button type="button" class="btn-print" (click)="imprimir()">
            Imprimir / Guardar PDF
          </button>
          <button type="button" class="btn-close" (click)="cerrarModal()">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .comprobante-overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 1.5rem;
      overflow-y: auto;
      background: rgba(28, 25, 23, 0.58);
      backdrop-filter: blur(2px);
    }

    .comprobante-wrapper {
      width: 100%;
      max-width: 380px;
      display: flex;
      flex-direction: column;
      align-items: center;
      margin: auto 0;
    }

    .ticket {
      position: relative;
      width: 340px;
      max-width: 100%;
      background: #ffffff;
      color: #1c1917;
      padding: 1.2rem 1rem 1.35rem;
      font-family: 'Courier New', ui-monospace, monospace;
      font-size: 0.72rem;
      line-height: 1.45;
      filter: drop-shadow(0 14px 35px rgba(0, 0, 0, 0.28));
    }

    .ticket::before,
    .ticket::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      height: 10px;
      background:
        linear-gradient(135deg, #ffffff 50%, transparent 50%) 0 0 / 14px 14px repeat-x,
        linear-gradient(45deg, #ffffff 50%, transparent 50%) 0 0 / 14px 14px repeat-x;
    }

    .ticket::before { top: -10px; }
    .ticket::after { bottom: -10px; transform: scaleY(-1); }

    .ticket-logo {
      display: block;
      height: 50px;
      width: auto;
      max-width: 100%;
      margin: 0 auto 0.35rem;
      object-fit: contain;
    }

    .ticket-company {
      text-align: center;
      font-weight: 700;
      font-size: 0.78rem;
      letter-spacing: 0.02em;
    }

    .ticket-center { text-align: center; }
    .ticket-dashes {
      text-align: center;
      color: #57534e;
      letter-spacing: 0.05em;
      margin: 0.45rem 0;
      white-space: nowrap;
      overflow: hidden;
    }

    .ticket-type {
      text-align: center;
      font-weight: 700;
      font-size: 0.82rem;
      letter-spacing: 0.03em;
    }

    .ticket-serie {
      text-align: center;
      font-weight: 700;
      font-size: 0.82rem;
    }

    .ticket-row {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .ticket-meta { margin: 0.35rem 0; }
    .ticket-client { margin: 0.35rem 0; }
    .ticket-client div { margin-bottom: 0.12rem; word-break: break-word; }

    .ticket-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0.35rem 0;
      table-layout: fixed;
    }

    .ticket-table th {
      border-top: 1px solid #1c1917;
      border-bottom: 1px solid #1c1917;
      padding: 0.3rem 0.2rem;
      font-size: 0.62rem;
      text-align: left;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .ticket-table td {
      padding: 0.3rem 0.2rem;
      vertical-align: top;
      font-size: 0.68rem;
      word-break: break-word;
    }

    .ticket-table th:nth-child(1),
    .ticket-table td:nth-child(1) { width: 44%; }
    .ticket-table th:nth-child(2),
    .ticket-table td:nth-child(2) { width: 14%; }
    .ticket-table th:nth-child(3),
    .ticket-table td:nth-child(3) { width: 21%; }
    .ticket-table th:nth-child(4),
    .ticket-table td:nth-child(4) { width: 21%; }
    .ticket-table th:nth-child(2),
    .ticket-table th:nth-child(3),
    .ticket-table th:nth-child(4) { text-align: right; }
    .ticket-table .num { text-align: right; white-space: nowrap; }

    .ticket-total-row {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.12rem 0;
    }

    .ticket-total-final {
      font-weight: 700;
      font-size: 0.86rem;
      margin-top: 0.15rem;
    }

    .ticket-solid-line {
      border-top: 1.5px solid #1c1917;
      margin: 0.5rem 0;
    }

    .ticket-amount-words {
      text-align: center;
      font-weight: 700;
      font-size: 0.68rem;
      line-height: 1.4;
    }

    .ticket-hash {
      margin-top: 0.5rem;
      font-size: 0.62rem;
      text-align: center;
      letter-spacing: 0.08em;
      word-break: break-all;
    }

    .ticket-footer {
      text-align: center;
      font-size: 0.62rem;
      margin-top: 0.3rem;
    }

    .ticket-thanks {
      text-align: center;
      font-weight: 700;
      margin-top: 0.25rem;
    }

    .ticket-actions {
      display: flex;
      gap: 0.75rem;
      justify-content: center;
      margin-top: 1.25rem;
      flex-wrap: wrap;
    }

    .btn-print,
    .btn-close {
      padding: 0.65rem 1rem;
      border-radius: 9px;
      border: 1px solid transparent;
      font-family: var(--app-font);
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s, color 0.2s;
    }

    .btn-print {
      background: var(--app-accent);
      color: #fff;
    }

    .btn-print:hover { background: var(--app-accent-hover); }

    .btn-close {
      background: #fff;
      color: var(--app-muted);
      border-color: var(--app-border);
    }

    .btn-close:hover { background: var(--app-accent-soft); color: var(--app-accent-hover); }

    @media (max-width: 480px) {
      .comprobante-overlay { padding: 0.5rem; }
      .ticket { width: 100%; font-size: 0.7rem; }
      .ticket-actions { width: 100%; }
      .btn-print, .btn-close { flex: 1; }
    }

    @media print {
      .comprobante-overlay {
        position: static;
        background: transparent;
        padding: 0;
        overflow: visible;
        backdrop-filter: none;
      }
      .comprobante-wrapper { max-width: none; margin: 0; }
      .ticket {
        width: 80mm;
        max-width: 80mm;
        margin: 0;
        filter: none;
        box-shadow: none;
      }
      .ticket-logo {
        filter: grayscale(100%) contrast(1.2);
      }
      .ticket-actions { display: none !important; }
    }
  `]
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
