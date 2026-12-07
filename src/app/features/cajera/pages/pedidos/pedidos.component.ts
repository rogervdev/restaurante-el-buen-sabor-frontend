import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { MenuService } from '../../../../core/services/menu.service';
import { PedidoService } from '../../../../core/services/pedido.service';
import { ClienteService, RucResponse } from '../../../../core/services/cliente.service';
import { MenuDiaResponse, PlatoMenuResponse, PresaResponse, ConfiguracionResponse, PlatoCarta } from '../../../../shared/models/menu.model';
import { PedidoRequest, PedidoDetalleRequest, PedidoResponse, CarritoItem } from '../../../../shared/models/pedido.model';
import { AppIconComponent } from '../../../../shared/components/app-icon/app-icon.component';
import { ComprobanteModalComponent } from '../../../../shared/components/comprobante-modal/comprobante-modal.component';
import { obtenerMensajeError } from '../../../../core/utils/error.util';

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    ToastModule,
    AppIconComponent,
    ComprobanteModalComponent
  ],
  providers: [MessageService],
  template: `
    <p-toast position="top-right"></p-toast>
    
    <div class="container">
      <!-- Header con banner de precios -->
      <header class="header">
        <div>
          <h1 class="title">Tomar Pedido</h1>
          <p class="subtitle">{{modoVenta === 'MENU' ? 'Menú del día' : 'Platos a la carta'}}</p>
        </div>
        
        <!-- Toggle Menú / Carta -->
        <div class="modo-toggle">
          <button class="toggle-btn" [class.active]="modoVenta === 'MENU'" (click)="cambiarModo('MENU')">
            <app-icon name="utensils" [size]="16"></app-icon> Menú del día
          </button>
          <button class="toggle-btn" [class.active]="modoVenta === 'CARTA'" (click)="cambiarModo('CARTA')">
            <app-icon name="bowl" [size]="16"></app-icon> Platos a la carta
          </button>
        </div>
        
        <!-- Banner de precios (siempre visible) -->
<div class="price-banner">
  <div class="price-item">
    <span class="price-label">Menú</span>
    <span class="price-value">S/ {{ config?.precioMenu ?? 0 }}</span>
  </div>
  <div class="price-divider"></div>
  <div class="price-item">
    <span class="price-label">Sin entrada</span>
    <span class="price-value">S/ {{ config?.precioMenuSinEntrada ?? config?.precioMenu ?? 0 }}</span>
  </div>
  <div class="price-divider"></div>
  <div class="price-item">
    <span class="price-label">Taper</span>
    <span class="price-value">S/ {{ config?.costoDescartable ?? 0 }}</span>
  </div>
  <div class="price-divider"></div>
  <div class="price-item">
    <span class="price-label">Delivery</span>
    <span class="price-value">S/ {{ config?.costoDelivery ?? 0 }}</span>
  </div>
</div>
      </header>

      <div class="layout">
        <!-- ═══════════════════════════════════════════════════════════════ -->
        <!-- COLUMNA IZQUIERDA: MENÚ / CARTA -->
        <!-- ═══════════════════════════════════════════════════════════════ -->
        <div class="menu-column">
          
          <!-- 1. ENTRADAS (SOLO MENÚ) -->
          <section class="section" *ngIf="modoVenta === 'MENU'">
            <h2 class="section-title"><app-icon name="salad" [size]="18"></app-icon> Entradas <span class="section-optional">(opcional)</span></h2>
            <div class="platos-grid">
              <div *ngFor="let plato of menuDelDia?.entradas" 
                   class="plato-card" [class.selected]="entradaSeleccionada?.id === plato.id"
                   [class.sin-stock]="plato.stock <= 0" (click)="plato.stock > 0 && seleccionarEntrada(plato)">
                <div class="plato-nombre" [class.tachado]="plato.stock <= 0">{{plato.nombre}}</div>
                <div class="plato-stock" [class.low]="plato.stock <= 5" [class.agotado]="plato.stock <= 0">
                  {{plato.stock <= 0 ? 'Agotado' : plato.stock + ' disp.'}}
                </div>
              </div>
              <div *ngIf="!menuDelDia?.entradas?.length" class="empty-state">No hay entradas disponibles</div>
            </div>
          </section>

          <!-- 2. SEGUNDOS (SOLO MENÚ) -->
          <section class="section" *ngIf="modoVenta === 'MENU'">
            <h2 class="section-title"><app-icon name="bowl" [size]="18"></app-icon> Segundos</h2>
            <div class="segundos-layout">
              <div class="segundos-platos">
                <div class="segundos-column-header">Platos base</div>
                <div class="platos-base-grid">
                  <div *ngFor="let plato of menuDelDia?.segundos" 
                       class="plato-base-card" [class.selected]="segundoSeleccionado?.id === plato.id"
                       [class.sin-stock]="plato.stock <= 0" (click)="plato.stock > 0 && seleccionarSegundo(plato)">
                    <div class="plato-base-nombre" [class.tachado]="plato.stock <= 0">{{plato.nombre}}</div>
                    <div class="plato-base-stock" [class.low]="plato.stock <= 5" [class.agotado]="plato.stock <= 0">
                      {{plato.stock <= 0 ? 'Agotado' : plato.stock + ' disp.'}}
                    </div>
                  </div>
                  <div *ngIf="!menuDelDia?.segundos?.length" class="empty-state">No hay segundos disponibles</div>
                </div>
              </div>
              <div class="segundos-divider"></div>
              <div class="segundos-presas">
                <div class="segundos-column-header">Presas disponibles</div>
                <div *ngIf="!segundoSeleccionado" class="presas-empty">Selecciona un plato base</div>
                <div *ngIf="segundoSeleccionado" class="presas-grid">
                  <button *ngFor="let presa of segundoSeleccionado.presasDisponibles" 
                          class="presa-card" [class.selected]="presaSeleccionada?.id === presa.id"
                          (click)="seleccionarPresa(presa)">
                    <div class="presa-nombre">{{presa.nombre}}</div>
                    <div class="presa-stock" [class.low]="(presa.stock || 0) <= 5">{{presa.stock || 0}} disp.</div>
                  </button>
                  <div *ngIf="!segundoSeleccionado.presasDisponibles?.length" class="presas-empty">No hay presas para este plato</div>
                </div>
              </div>
            </div>
          </section>

          <!-- 3. PLATOS A LA CARTA (SOLO CARTA) -->
          <section class="section" *ngIf="modoVenta === 'CARTA'">
            <h2 class="section-title"><app-icon name="plate" [size]="18"></app-icon> Platos Principales</h2>
            <div class="platos-grid">
              <div *ngFor="let plato of platosCarta" 
                   class="plato-card" 
                   [class.selected]="platoCartaSeleccionado?.id === plato.id"
                   [class.sin-stock]="plato.stock <= 0" 
                   (click)="plato.stock > 0 && seleccionarPlatoCarta(plato)">
                <div class="plato-nombre" [class.tachado]="plato.stock <= 0">{{plato.nombre}}</div>
                <div class="plato-precio" style="color: #16a34a; font-weight: 700; font-size: 1.1rem; margin: 0.25rem 0;">
                  S/ {{plato.precio.toFixed(2)}}
                </div>
                <div class="plato-stock" [class.low]="plato.stock <= 5" [class.agotado]="plato.stock <= 0">
                  {{plato.stock <= 0 ? 'Agotado' : plato.stock + ' disp.'}}
                </div>
              </div>
              <div *ngIf="!platosCarta.length" class="empty-state">No hay platos a la carta disponibles</div>
            </div>
          </section>

          <!-- 4. BEBIDAS (VISIBLE EN AMBOS MODOS) -->
          <section class="section">
            <h2 class="section-title"><app-icon name="cup" [size]="18"></app-icon> Bebidas</h2>
            <div class="platos-grid">
              <div *ngFor="let plato of menuDelDia?.bebidas" 
                   class="plato-card" [class.selected]="bebidaSeleccionada?.id === plato.id"
                   [class.sin-stock]="plato.stock <= 0" (click)="plato.stock > 0 && seleccionarBebida(plato)">
                <div class="plato-nombre" [class.tachado]="plato.stock <= 0">{{plato.nombre}}</div>
                <div class="plato-stock" [class.low]="plato.stock <= 5" [class.agotado]="plato.stock <= 0">
                  {{plato.stock <= 0 ? 'Agotado' : plato.stock + ' disp.'}}
                </div>
              </div>
              <div *ngIf="!menuDelDia?.bebidas?.length" class="empty-state">No hay bebidas disponibles</div>
            </div>
          </section>

          <!-- 5. CONTROLES GLOBALES -->
          <section class="section controles-globales">
            <div class="controles-card">
              <h3 class="controles-title"><app-icon name="sliders" [size]="18"></app-icon> Finalizar selección</h3>
              
              <div class="resumen-seleccion">
                <div class="resumen-item" *ngIf="modoVenta === 'MENU'">
                  <span class="resumen-label"><app-icon name="salad" [size]="14"></app-icon> Entrada:</span>
                  <span class="resumen-valor">{{entradaSeleccionada?.nombre || 'Sin entrada'}}</span>
                </div>
                
                <div class="resumen-item" [class.incompleto]="modoVenta === 'MENU' ? !segundoSeleccionado : !platoCartaSeleccionado">
                  <span class="resumen-label">
                    <app-icon [name]="modoVenta === 'MENU' ? 'bowl' : 'plate'" [size]="14"></app-icon>
                    {{modoVenta === 'MENU' ? 'Segundo:' : 'Plato:'}}
                  </span>
                  <span class="resumen-valor">{{(modoVenta === 'MENU' ? segundoSeleccionado?.nombre : platoCartaSeleccionado?.nombre) || '—'}}</span>
                </div>
                
                <div class="resumen-item" *ngIf="modoVenta === 'MENU'" [class.incompleto]="requierePresa() && !presaSeleccionada">
                  <span class="resumen-label"><app-icon name="drumstick" [size]="14"></app-icon> Presa:</span>
                  <span class="resumen-valor">{{presaSeleccionada?.nombre || (requierePresa() ? '—' : 'No aplica')}}</span>
                </div>
                
                <div class="resumen-item" [class.incompleto]="!bebidaSeleccionada">
                  <span class="resumen-label"><app-icon name="cup" [size]="14"></app-icon> Bebida:</span>
                  <span class="resumen-valor">{{bebidaSeleccionada?.nombre || '—'}}</span>
                </div>
              </div>

              <div class="control-row">
                <label class="control-label"><app-icon name="note" [size]="15"></app-icon> Observación <span class="optional">(opcional)</span></label>
                <input type="text" [(ngModel)]="observacionTemporal" class="control-input" placeholder="Ej: Sin ají, sin cebolla..." />
              </div>

              <div class="control-row">
                <label class="control-label"><app-icon name="hash" [size]="15"></app-icon> Cantidad</label>
                <div class="cantidad-control">
                  <button class="cantidad-btn" (click)="decrementarCantidad()" [disabled]="cantidadTemporal <= 1">−</button>
                  <input type="number" [(ngModel)]="cantidadTemporal" class="cantidad-input" min="1" max="99" />
                  <button class="cantidad-btn" (click)="incrementarCantidad()" [disabled]="cantidadTemporal >= 99">+</button>
                </div>
              </div>

              <div class="controles-actions">
                <button class="btn-cancel" (click)="limpiarSeleccion()">Limpiar</button>
                <button class="btn-add" [disabled]="!puedeAgregar()" (click)="agregarAlCarrito()">
                  Agregar {{cantidadTemporal}} al pedido →
                </button>
              </div>
            </div>
          </section>

        </div>

        <!-- ═══════════════════════════════════════════════════════════════ -->
        <!-- COLUMNA DERECHA: CARRITO -->
        <!-- ═══════════════════════════════════════════════════════════════ -->
        <div class="cart-column">
          <div class="cart-card">
            <h2 class="cart-title"><app-icon name="cart" [size]="19"></app-icon> Pedido Actual</h2>

            <div class="cart-section">
              <label class="section-label">Tipo de pedido</label>
              <div class="radio-group">
                <label class="radio-label">
                  <input type="radio" [(ngModel)]="datosPedidoBase.tipo" value="MESA" />
                  <span><app-icon name="plate" [size]="16"></app-icon> Mesa</span>
                </label>
                <label class="radio-label">
                  <input type="radio" [(ngModel)]="datosPedidoBase.tipo" value="LLEVAR" />
                  <span><app-icon name="bag" [size]="16"></app-icon> Para llevar</span>
                </label>
              </div>
              <div *ngIf="datosPedidoBase.tipo === 'LLEVAR'" class="checkbox-group">
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="datosPedidoBase.requiereDelivery" />
                  <span>Requiere delivery (+S/{{config?.costoDelivery || 2}})</span>
                </label>
              </div>
            </div>

            <div class="cart-section cliente-section">
              <label class="section-label">
                Datos del cliente <span class="optional">(opcional)</span>
              </label>

              <div class="cliente-ruc-row">
                <input
                  type="text"
                  [ngModel]="clienteDocumento"
                  (ngModelChange)="onDocumentoChange($event)"
                  class="control-input"
                  inputmode="numeric"
                  [attr.maxlength]="tipoComprobante === 'FACTURA' ? 11 : 8"
                  autocomplete="off"
                  [placeholder]="tipoComprobante === 'FACTURA' ? 'RUC (11 dígitos) *' : 'DNI (opcional, 8 dígitos)'" />
                <button *ngIf="tipoComprobante === 'FACTURA'" type="button" class="btn-sunat" (click)="consultarRuc()" [disabled]="buscandoRuc || clienteDocumento.length !== 11">
                  <app-icon name="search" [size]="15"></app-icon>
                  <span>{{ buscandoRuc ? 'Consultando...' : 'Buscar SUNAT' }}</span>
                </button>
                <button type="button" class="btn-cliente-icon clear"
                        *ngIf="clienteDocumento || rucEncontrado || rucError"
                        (click)="limpiarRuc()" title="Limpiar documento">
                  <app-icon name="x" [size]="15"></app-icon>
                </button>
              </div>

              <div *ngIf="rucEncontrado" class="cliente-badge cliente-badge-sunat">
                <app-icon name="check" [size]="14"></app-icon>
                SUNAT:
                <span class="ruc-estado" [class.estado-activo]="rucEstado.toUpperCase() === 'ACTIVO'"
                      [class.estado-inactivo]="rucEstado && rucEstado.toUpperCase() !== 'ACTIVO'">
                  {{ rucEstado || 'CONSULTADO' }}
                </span>
              </div>
              <div *ngIf="rucError" class="cliente-badge cliente-badge-error">
                <app-icon name="x" [size]="14"></app-icon> {{ rucError }}
              </div>

              <div class="cliente-fields">
                <input type="text" [(ngModel)]="datosPedidoBase.clienteNombre" class="control-input"
                       autocomplete="off"
                       [placeholder]="tipoComprobante === 'FACTURA' ? 'Razón Social *' : 'Nombre del cliente (opcional)'" />
              </div>
            </div>

            <div class="cart-section">
              <label class="section-label">Comprobante</label>
              <div class="comprobante-toggle">
                <button type="button" [class.active]="tipoComprobante === 'BOLETA'" (click)="cambiarTipoComprobante('BOLETA')">Boleta</button>
                <button type="button" [class.active]="tipoComprobante === 'FACTURA'" (click)="cambiarTipoComprobante('FACTURA')">Factura</button>
              </div>
              <div class="comprobante-toggle concepto">
                <button type="button" [class.active]="conceptoComprobante === 'DETALLADO'" (click)="conceptoComprobante = 'DETALLADO'">Detallado</button>
                <button type="button" [class.active]="conceptoComprobante === 'POR_CONSUMO'" (click)="conceptoComprobante = 'POR_CONSUMO'">Por consumo</button>
              </div>
            </div>

            <div class="cart-section">
              <label class="section-label">Items ({{totalItems}})</label>
              <div *ngIf="carrito.length === 0" class="empty-cart">Selecciona un plato del menú</div>

              <div *ngFor="let item of carrito; let i = index" class="cart-item">
                <div class="cart-item-header">
                  <div class="cart-item-info">
                    <div class="cart-item-name">{{item.nombrePlato}} <span class="cantidad-badge">×{{item.cantidad}}</span></div>
                    <div class="cart-item-details">
                      <span *ngIf="item.nombreEntrada" class="detail-tag">+ {{item.nombreEntrada}}</span>
                      <span *ngIf="!item.nombreEntrada && item.platoId" class="detail-tag">Sin entrada</span>
                      <span *ngIf="item.nombreBebida" class="detail-tag">+ {{item.nombreBebida}}</span>
                      <span *ngIf="item.nombrePresa" class="detail-tag presa">Con {{item.nombrePresa}}</span>
                    </div>
                    <div *ngIf="item.observacion" class="observacion-text">"{{item.observacion}}"</div>
                  </div>
                  <button class="btn-remove" (click)="eliminarItem(i)" title="Quitar">
                    <app-icon name="x" [size]="15"></app-icon>
                  </button>
                </div>
                <div class="cantidad-control-small">
                  <button class="cantidad-btn-small" (click)="decrementarItem(i)" [disabled]="item.cantidad <= 1">−</button>
                  <span class="cantidad-value">{{item.cantidad}}</span>
                  <button class="cantidad-btn-small" (click)="incrementarItem(i)" [disabled]="item.cantidad >= 99">+</button>
                </div>
                <div class="cart-item-price">S/ {{(item.precioUnitario * item.cantidad).toFixed(2)}}</div>
              </div>
            </div>

            <div class="cart-section totals">
              <div class="total-row">
                <span>Subtotal</span>
                <span>S/ {{subtotal.toFixed(2)}}</span>
              </div>
              <div class="total-row" *ngIf="costoDescartable > 0">
                <span>Descartable ({{segundosEnCarrito}}x)</span>
                <span>S/ {{costoDescartable.toFixed(2)}}</span>
              </div>
              <div class="total-row" *ngIf="costoDelivery > 0">
                <span>Delivery</span>
                <span>S/ {{costoDelivery.toFixed(2)}}</span>
              </div>
              <div class="total-row final">
                <span>TOTAL</span>
                <span class="total-amount">S/ {{total.toFixed(2)}}</span>
              </div>
            </div>

            <div class="cart-section">
              <label class="section-label">Método de pago</label>
              <select [(ngModel)]="datosPedidoBase.metodoPago" class="control-input">
                <option value="EFECTIVO">Efectivo</option>
                <option value="YAPE">Yape</option>
                <option value="PLIN">Plin</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>

              <div *ngIf="datosPedidoBase.metodoPago === 'EFECTIVO'" class="monto-group">
                <label class="control-label-small">Monto recibido</label>
                <input type="number" step="0.01" min="0" [(ngModel)]="datosPedidoBase.montoRecibido" class="control-input" placeholder="0.00" />
                <div *ngIf="datosPedidoBase.montoRecibido >= total && datosPedidoBase.montoRecibido > 0" class="vuelto-positive">
                  Vuelto: S/ {{ (datosPedidoBase.montoRecibido - total).toFixed(2) }}
                </div>
                <div *ngIf="datosPedidoBase.montoRecibido > 0 && datosPedidoBase.montoRecibido < total" class="vuelto-negative">
                  Faltan S/ {{ (total - datosPedidoBase.montoRecibido).toFixed(2) }}
                </div>
              </div>
            </div>

            <button class="btn-confirm" [disabled]="!puedeConfirmar() || guardandoPedido" (click)="confirmarPedido()">
              <span>{{ guardandoPedido ? 'Guardando...' : 'Confirmar pedido' }}</span>
              <span class="btn-arrow">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <app-comprobante-modal
      *ngIf="modalComprobanteVisible && pedidoComprobante"
      [pedido]="pedidoComprobante"
      (cerrar)="modalComprobanteVisible = false">
    </app-comprobante-modal>
  `,
  styles: [`
    :host { display: block; font-family: var(--app-font); color: #1a1a1a; }
    * { box-sizing: border-box; }
    .container { max-width: 1400px; margin: 0 auto; padding: 2rem; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid #eaeaea; }
    .title { font-size: 1.75rem; font-weight: 600; margin: 0 0 0.25rem 0; }
    .subtitle { font-size: 0.9rem; color: #666; margin: 0; }
    
    .modo-toggle { display: flex; gap: 0.5rem; background: #f5f5f5; padding: 0.4rem; border-radius: 10px; }
    .toggle-btn { padding: 0.6rem 1.25rem; border: none; border-radius: 8px; background: transparent; cursor: pointer; font-size: 0.9rem; font-weight: 500; transition: all 0.2s; font-family: inherit; color: #666; }
    .toggle-btn.active { background: #fff; color: #1a1a1a; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .toggle-btn:hover:not(.active) { color: #1a1a1a; }

    .price-banner { display: flex; gap: 1.5rem; background: #f5f5f5; padding: 0.75rem 1.5rem; border-radius: 12px; }
    .price-item { display: flex; flex-direction: column; align-items: center; }
    .price-label { font-size: 0.75rem; color: #666; text-transform: uppercase; }
    .price-value { font-size: 1.1rem; font-weight: 600; color: #1a1a1a; }
    .price-divider { width: 1px; background: #ddd; }

    .layout { display: grid; grid-template-columns: 1fr 400px; gap: 2rem; }
    @media (max-width: 1024px) { .layout { grid-template-columns: 1fr; } }

    .section { margin-bottom: 2rem; }
    .section-title { font-size: 1.1rem; font-weight: 600; margin: 0 0 1rem 0; display: flex; align-items: center; gap: 0.5rem; }
    .section-icon { font-size: 1.2rem; }
    .section-optional { font-size: 0.72rem; color: #94a3b8; font-weight: 400; margin-left: 0.15rem; }
    .platos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; }

    .plato-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 10px; padding: 1rem; display: flex; flex-direction: column; justify-content: space-between; align-items: center; text-align: center; cursor: pointer; transition: all 0.2s; }
    .plato-card:hover { border-color: #1a1a1a; transform: translateY(-1px); box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
    .plato-card.selected { border-color: #16a34a; background: #f0fdf4; border-width: 2px; }
    .plato-nombre { font-weight: 600; font-size: 0.95rem; margin-bottom: 0.25rem; }
    .plato-stock { font-size: 0.7rem; color: #16a34a; font-weight: 500; background: #f0fdf4; padding: 0.15rem 0.5rem; border-radius: 999px; }
    .plato-stock.low { color: #dc2626; background: #fef2f2; }

    .segundos-layout { display: grid; grid-template-columns: 2fr 1.5fr; gap: 0; background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; overflow: hidden; }
    .segundos-column-header { font-size: 0.75rem; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.05em; padding: 0.75rem 1rem; background: #fafafa; border-bottom: 1px solid #e5e5e5; }
    .segundos-platos { border-right: 2px solid #e5e5e5; min-height: 200px; }
    .segundos-divider { display: none; }
    .platos-base-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.75rem; padding: 1rem; }
    .plato-base-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 8px; padding: 0.85rem; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; align-items: center; text-align: center; }
    .plato-base-card:hover { border-color: #1a1a1a; transform: translateY(-1px); box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
    .plato-base-card.selected { border-color: #16a34a; background: #f0fdf4; border-width: 2px; }
    .plato-base-nombre { font-weight: 600; font-size: 0.9rem; color: #1a1a1a; margin-bottom: 0.5rem; }
    .plato-base-stock { font-size: 0.7rem; color: #16a34a; font-weight: 500; background: #f0fdf4; padding: 0.15rem 0.5rem; border-radius: 999px; }
    .plato-base-stock.low { color: #dc2626; background: #fef2f2; }

    .segundos-presas { background: #fafafa; }
    .presas-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; padding: 1rem; }
    .presa-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 8px; padding: 0.85rem; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; align-items: center; text-align: center; position: relative; font-family: inherit; }
    .presa-card:hover { border-color: #1a1a1a; transform: translateY(-1px); box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
    .presa-card.selected { border-color: #16a34a; background: #f0fdf4; border-width: 2px; }
    .presa-nombre { font-weight: 600; font-size: 0.9rem; color: #1a1a1a; margin-bottom: 0.5rem; }
    .presa-stock { font-size: 0.7rem; color: #16a34a; font-weight: 500; background: #f0fdf4; padding: 0.15rem 0.5rem; border-radius: 999px; }
    .presa-stock.low { color: #dc2626; background: #fef2f2; }
    .presas-empty { color: #999; font-size: 0.9rem; padding: 2rem 1rem; text-align: center; font-style: italic; }

    .controles-globales { margin-top: 1rem; }
    .controles-card { background: #fff; border: 2px solid #e5e5e5; border-radius: 12px; padding: 1.5rem; }
    .controles-title { font-size: 1.1rem; font-weight: 600; margin: 0 0 1.25rem 0; color: #1a1a1a; }
    .resumen-seleccion { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 1.5rem; padding: 1rem; background: #fafafa; border-radius: 8px; }
    .resumen-item { display: flex; flex-direction: column; gap: 0.25rem; }
    .resumen-item.incompleto .resumen-valor { color: #dc2626; font-style: italic; }
    .resumen-item:not(.incompleto) .resumen-valor { color: #16a34a; font-weight: 600; }
    .resumen-label { font-size: 0.75rem; color: #666; text-transform: uppercase; }
    .resumen-valor { font-size: 0.95rem; }

    .control-row { margin-bottom: 1rem; }
    .control-label { display: block; font-size: 0.85rem; font-weight: 600; color: #333; margin-bottom: 0.5rem; }
    .optional { font-weight: 400; color: #999; font-size: 0.8rem; }
    .control-input { width: 100%; padding: 0.65rem 0.85rem; border: 1px solid #e5e5e5; border-radius: 8px; font-size: 0.95rem; background: #fff; font-family: inherit; }
    .control-input:focus { outline: none; border-color: #1a1a1a; }

    .cantidad-control { display: flex; align-items: center; gap: 0.5rem; }
    .cantidad-btn { width: 40px; height: 40px; border: 1px solid #e5e5e5; border-radius: 8px; background: #fff; cursor: pointer; font-size: 1.2rem; font-weight: 600; transition: all 0.2s; }
    .cantidad-btn:hover:not(:disabled) { border-color: #1a1a1a; background: #f5f5f5; }
    .cantidad-btn:disabled { opacity: 0.3; cursor: not-allowed; }
    .cantidad-input { width: 70px; padding: 0.6rem; border: 1px solid #e5e5e5; border-radius: 8px; font-size: 1.1rem; font-weight: 600; text-align: center; }
    .cantidad-input:focus { outline: none; border-color: #1a1a1a; }

    .controles-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #f0f0f0; }
    .btn-cancel, .btn-add { padding: 0.75rem 1.5rem; border-radius: 8px; font-size: 0.95rem; font-weight: 500; cursor: pointer; border: none; transition: all 0.2s; font-family: inherit; }
    .btn-cancel { background: #f5f5f5; color: #666; }
    .btn-cancel:hover { background: #e5e5e5; }
    .btn-add { background: #1a1a1a; color: #fff; }
    .btn-add:hover:not(:disabled) { background: #000; }
    .btn-add:disabled { background: #e5e5e5; color: #999; cursor: not-allowed; }
    .empty-state { color: #999; font-size: 0.9rem; padding: 1rem; text-align: center; }

    .cart-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 16px; padding: 1.5rem; position: sticky; top: 2rem; }
    .cart-title { font-size: 1.1rem; font-weight: 600; margin: 0 0 1.5rem 0; padding-bottom: 1rem; border-bottom: 1px solid #f0f0f0; }
    .cart-section { margin-bottom: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid #f0f0f0; }
    .cart-section:last-of-type { border-bottom: none; }
    .section-label { display: block; font-size: 0.75rem; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem; }
    .radio-group { display: flex; gap: 1rem; }
    .radio-label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.9rem; }
    .radio-label input[type="radio"] { width: 16px; height: 16px; cursor: pointer; }
    .checkbox-group { margin-top: 0.75rem; }
    .checkbox-label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.85rem; color: #333; }
    .checkbox-label input[type="checkbox"] { width: 16px; height: 16px; cursor: pointer; }
    .empty-cart { color: #999; font-size: 0.9rem; padding: 1rem; text-align: center; }

    .cart-item { padding: 0.75rem 0; border-bottom: 1px solid #f5f5f5; }
    .cart-item:last-child { border-bottom: none; }
    .cart-item-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; }
    .cart-item-info { flex: 1; }
    .cart-item-name { font-weight: 600; font-size: 0.95rem; margin-bottom: 0.25rem; }
    .cantidad-badge { font-size: 0.85rem; color: #666; font-weight: 500; }
    .btn-remove { background: none; border: none; color: #999; cursor: pointer; font-size: 0.9rem; padding: 0.25rem 0.5rem; border-radius: 4px; }
    .btn-remove:hover { background: #fee2e2; color: #dc2626; }
    .cart-item-details { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.25rem; }
    .detail-tag { font-size: 0.75rem; color: #666; background: #f5f5f5; padding: 0.15rem 0.5rem; border-radius: 4px; }
    .detail-tag.presa { background: #fef3c7; color: #92400e; }
    .observacion-text { font-size: 0.75rem; color: #dc2626; font-style: italic; margin-top: 0.25rem; }

    .cantidad-control-small { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; }
    .cantidad-btn-small { width: 28px; height: 28px; border: 1px solid #e5e5e5; border-radius: 6px; background: #fff; cursor: pointer; font-size: 1rem; font-weight: 600; transition: all 0.2s; }
    .cantidad-btn-small:hover:not(:disabled) { border-color: #1a1a1a; background: #f5f5f5; }
    .cantidad-btn-small:disabled { opacity: 0.3; cursor: not-allowed; }
    .cantidad-value { font-weight: 600; font-size: 0.95rem; min-width: 30px; text-align: center; }
    .cart-item-price { font-weight: 600; font-size: 0.9rem; text-align: right; margin-top: 0.5rem; }

    .totals { border-bottom: none; padding-bottom: 0; }
    .total-row { display: flex; justify-content: space-between; padding: 0.35rem 0; font-size: 0.9rem; color: #666; }
    .total-row.final { padding-top: 0.75rem; margin-top: 0.5rem; border-top: 2px solid #1a1a1a; font-size: 1.1rem; font-weight: 700; color: #1a1a1a; }
    .total-amount { font-size: 1.25rem; }

    .monto-group { margin-top: 0.75rem; }
    .control-label-small { display: block; font-size: 0.8rem; color: #666; margin-bottom: 0.4rem; }
    .vuelto-positive { margin-top: 0.5rem; padding: 0.5rem 0.75rem; background: #f0fdf4; color: #16a34a; border-radius: 6px; font-size: 0.85rem; font-weight: 500; }
    .vuelto-negative { margin-top: 0.5rem; padding: 0.5rem 0.75rem; background: #fef2f2; color: #dc2626; border-radius: 6px; font-size: 0.85rem; font-weight: 500; }

    .btn-confirm { width: 100%; padding: 0.9rem; background: #1a1a1a; color: #fff; border: none; border-radius: 10px; font-size: 0.95rem; font-weight: 600; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: all 0.2s; font-family: inherit; }
    .btn-confirm:hover:not(:disabled) { background: #000; transform: translateY(-1px); }
    .btn-confirm:disabled { background: #e5e5e5; color: #999; cursor: not-allowed; }
    .btn-arrow { font-size: 1.2rem; }

    .plato-card.sin-stock, .plato-base-card.sin-stock { opacity: 0.5; cursor: not-allowed; background: #f5f5f5; border-color: #ddd !important; }
    .plato-card.sin-stock:hover, .plato-base-card.sin-stock:hover { border-color: #ddd !important; background: #f5f5f5; transform: none; box-shadow: none; }
    .tachado { text-decoration: line-through; color: #999; }
    .plato-stock.agotado, .plato-base-stock.agotado { background: #fee2e2; color: #dc2626; font-weight: 600; }

    /* ═══════════════════════════════════════════════════════════ */
    /* WARM RESTAURANT THEME OVERRIDES */
    /* ═══════════════════════════════════════════════════════════ */
    :host { color: var(--app-text); }
    .title { color: var(--app-text); }
    .subtitle { color: var(--app-muted); }
    .header { border-bottom-color: var(--app-border); flex-wrap: wrap; gap: 1rem; }
    .modo-toggle { background: #F5F5F4; }
    .toggle-btn { display: inline-flex; align-items: center; gap: 0.4rem; color: var(--app-muted); }
    .toggle-btn.active { background: var(--app-accent-soft); color: var(--app-accent-hover); box-shadow: 0 1px 2px rgba(217, 93, 57, 0.08); }
    .toggle-btn:hover:not(.active) { color: var(--app-text); }
    .price-banner { background: var(--app-surface); border: 1px solid var(--app-border); box-shadow: 0 1px 2px rgba(28, 25, 23, 0.03); flex-wrap: wrap; }
    .price-label { color: var(--app-muted); }
    .price-value { color: var(--app-accent-hover); }
    .price-divider { background: var(--app-border); }
    .section-title { color: var(--app-text); }
    .plato-card, .plato-base-card, .presa-card { border-color: var(--app-border); border-radius: var(--app-radius-sm); }
    .plato-card:hover, .plato-base-card:hover, .presa-card:hover { border-color: var(--app-accent); box-shadow: 0 6px 18px rgba(217, 93, 57, 0.10); }
    .plato-card.selected, .plato-base-card.selected, .presa-card.selected { border-color: var(--app-accent); background: var(--app-accent-soft); }
    .plato-stock, .plato-base-stock, .presa-stock { background: var(--app-success-soft); color: var(--app-success); }
    .plato-stock.low, .plato-base-stock.low, .presa-stock.low { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .plato-stock.agotado, .plato-base-stock.agotado { background: var(--app-danger-soft); color: var(--app-danger); }
    .segundos-layout { border-color: var(--app-border); border-radius: var(--app-radius-sm); }
    .segundos-column-header { background: #F5F5F4; color: var(--app-muted); border-bottom-color: var(--app-border); }
    .segundos-platos { border-right-color: var(--app-border); }
    .segundos-presas { background: #FDFCFB; }
    .controles-card { border-color: var(--app-border); border-radius: var(--app-radius); background: var(--app-surface); box-shadow: var(--app-shadow); }
    .controles-title { display: flex; align-items: center; gap: 0.45rem; color: var(--app-text); }
    .resumen-seleccion { background: #FDFCFB; border: 1px solid var(--app-border); }
    .resumen-label { display: inline-flex; align-items: center; gap: 0.3rem; color: var(--app-muted); }
    .resumen-item.incompleto .resumen-valor { color: var(--app-accent-hover); }
    .resumen-item:not(.incompleto) .resumen-valor { color: var(--app-success); }
    .control-label { display: flex; align-items: center; gap: 0.35rem; color: var(--app-text); }
    .control-input, .cantidad-input, .cantidad-btn, .cantidad-btn-small { border-color: var(--app-border); border-radius: 9px; }
    .control-input:focus, .cantidad-input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.10); }
    .cantidad-btn:hover:not(:disabled), .cantidad-btn-small:hover:not(:disabled) { border-color: var(--app-accent); background: var(--app-accent-soft); }
    .btn-add { background: var(--app-accent); color: #fff; }
    .btn-add:hover:not(:disabled) { background: var(--app-accent-hover); }
    .btn-cancel { background: #F5F5F4; color: var(--app-muted); }
    .btn-cancel:hover { background: #E7E5E4; }
    .cart-card { border-color: var(--app-border); border-radius: var(--app-radius); background: var(--app-surface); box-shadow: var(--app-shadow); }
    .cart-title { display: flex; align-items: center; gap: 0.45rem; color: var(--app-text); border-bottom-color: var(--app-border); }
    .cliente-section { border-radius: var(--app-radius-sm); }
    .cliente-section.cliente-destacado { background: #FDFCFB; border-left: 3px solid var(--app-accent); padding-left: 0.75rem; }
    .cliente-section.cliente-required { border-left-color: var(--app-danger); }
    .btn-cliente-icon { width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; border: 1px solid var(--app-border); border-radius: 9px; background: var(--app-surface); color: var(--app-muted); cursor: pointer; }
    .btn-cliente-icon:hover:not(:disabled) { background: var(--app-accent-soft); border-color: #FED7AA; color: var(--app-accent-hover); }
    .btn-cliente-icon:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-cliente-icon.clear:hover { background: var(--app-danger-soft); border-color: #FECACA; color: var(--app-danger); }
    .cliente-fields { display: grid; grid-template-columns: 1fr; gap: 0.5rem; margin-top: 0.6rem; }
    .cliente-badge { display: inline-flex; align-items: center; gap: 0.35rem; margin-top: 0.55rem; padding: 0.35rem 0.55rem; border-radius: 8px; font-size: 0.75rem; font-weight: 600; }
    .cliente-badge-success { background: var(--app-success-soft); color: var(--app-success); }
    .cliente-badge-new { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .cliente-ruc-row { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.6rem; }
    .cliente-ruc-row .control-input { flex: 1; min-width: 0; }
    .btn-sunat { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.55rem 0.7rem; border: 1px solid var(--app-accent); border-radius: 9px; background: var(--app-accent-soft); color: var(--app-accent-hover); font-size: 0.78rem; font-weight: 600; font-family: var(--app-font); cursor: pointer; white-space: nowrap; }
    .btn-sunat:hover:not(:disabled) { background: #FFEDD5; }
    .btn-sunat:disabled { opacity: 0.5; cursor: not-allowed; }
    .cliente-badge-sunat { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .ruc-estado { font-weight: 700; }
    .estado-activo { color: var(--app-success); }
    .estado-inactivo { color: var(--app-danger); }
    .cliente-badge-error { background: var(--app-danger-soft); color: var(--app-danger); }
    .comprobante-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 0.35rem; background: #F5F5F4; padding: 0.25rem; border-radius: 999px; margin-bottom: 0.5rem; }
    .comprobante-toggle button { border: none; background: transparent; color: var(--app-muted); padding: 0.5rem 0.4rem; border-radius: 999px; font-size: 0.78rem; font-weight: 600; font-family: var(--app-font); cursor: pointer; }
    .comprobante-toggle button.active { background: var(--app-accent-soft); color: var(--app-accent-hover); box-shadow: 0 1px 2px rgba(217, 93, 57, 0.08); }
    .comprobante-toggle.concepto { margin-bottom: 0; }
    .cliente-section .optional { font-weight: 400; color: var(--app-muted); text-transform: none; letter-spacing: 0; font-size: 0.72rem; }
    .section-label { color: var(--app-muted); }
    .radio-label span { display: inline-flex; align-items: center; gap: 0.35rem; }
    .cart-section { border-bottom-color: #F5F5F4; }
    .cart-item { border-bottom-color: #F5F5F4; }
    .detail-tag { background: #F5F5F4; color: var(--app-muted); }
    .detail-tag.presa { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .total-row { color: var(--app-muted); }
    .total-row.final { border-top-color: var(--app-accent); color: var(--app-text); }
    .total-amount { color: var(--app-accent-hover); }
    .vuelto-positive { background: var(--app-success-soft); color: var(--app-success); }
    .vuelto-negative { background: var(--app-danger-soft); color: var(--app-danger); }
    .btn-confirm { background: var(--app-accent); }
    .btn-confirm:hover:not(:disabled) { background: var(--app-accent-hover); }
    .btn-confirm:disabled { background: #E7E5E4; color: #A8A29E; }
    .empty-state, .empty-cart, .presas-empty { color: var(--app-muted); }
    .btn-remove:hover { background: var(--app-danger-soft); color: var(--app-danger); }
    .plato-card.sin-stock, .plato-base-card.sin-stock { background: #F5F5F4; border-color: var(--app-border) !important; }

    /* ═══════════════════════════════════════════════════════════ */
    /* MOBILE (< 768px) */
    /* ═══════════════════════════════════════════════════════════ */
    @media (max-width: 767px) {
      .container { padding: 1rem; max-width: 100%; }
      .layout { grid-template-columns: 1fr; gap: 1rem; }
      .menu-column, .cart-column { min-width: 0; width: 100%; }
      .header { flex-direction: column; align-items: stretch; }
      .modo-toggle { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; }
      .toggle-btn { white-space: nowrap; padding: 0.55rem 0.4rem; font-size: 0.78rem; justify-content: center; }
      .price-banner { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; width: 100%; padding: 0.75rem; }
      .price-divider { display: none; }
      .price-item { background: #FDFCFB; border: 1px solid var(--app-border); border-radius: 10px; padding: 0.5rem; }
      .price-label { font-size: 0.68rem; }
      .price-value { font-size: 1rem; }
      .platos-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.625rem; }
      .platos-base-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.625rem; padding: 0.75rem; }
      .presas-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.625rem; padding: 0.75rem; }
      .plato-card, .plato-base-card, .presa-card { padding: 0.7rem; }
      .segundos-layout { grid-template-columns: 1fr; }
      .segundos-platos { border-right: none; border-bottom: 2px solid var(--app-border); }
      .segundos-presas { width: 100%; }
      .controles-card { padding: 1rem; }
      .resumen-seleccion { grid-template-columns: 1fr 1fr; gap: 0.5rem; padding: 0.75rem; }
      .cart-card { position: static; top: auto; width: 100%; }
      .cliente-ruc-row { flex-wrap: wrap; }
      .cliente-ruc-row .control-input { flex: 1 1 100%; }
      .btn-sunat { flex: 1 1 auto; justify-content: center; }
      .cart-item-price { text-align: left; }
      .btn-confirm { font-size: 0.9rem; }
    }
  `]
})
export class PedidosComponent implements OnInit {
  private menuService = inject(MenuService);
  private pedidoService = inject(PedidoService);
  private clienteService = inject(ClienteService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);

  menuDelDia: MenuDiaResponse | null = null;
  config: ConfiguracionResponse | null = null;
  modoVenta: 'MENU' | 'CARTA' = 'MENU';
  
  platosCarta: PlatoCarta[] = [];
  platoCartaSeleccionado: PlatoCarta | null = null; //  CORREGIDO
  
  entradaSeleccionada: PlatoMenuResponse | null = null;
  segundoSeleccionado: PlatoMenuResponse | null = null;
  presaSeleccionada: PresaResponse | null = null;
  bebidaSeleccionada: PlatoMenuResponse | null = null;
  observacionTemporal: string = '';
  cantidadTemporal: number = 1;

  carrito: CarritoItem[] = [];
  nextItemId = 1;

  tipoComprobante: 'BOLETA' | 'FACTURA' = 'BOLETA';
  conceptoComprobante: 'DETALLADO' | 'POR_CONSUMO' = 'DETALLADO';
  clienteDocumento = '';
  buscandoRuc = false;
  rucEncontrado = false;
  rucEstado = '';
  rucError = '';

  pedidoComprobante: PedidoResponse | null = null;
  modalComprobanteVisible = false;
  guardandoPedido = false;

  datosPedidoBase = {
    clienteNombre: '',
    tipo: 'MESA' as 'MESA' | 'LLEVAR',
    tipoVenta: 'MENU' as 'MENU' | 'CARTA',
    metodoPago: 'EFECTIVO' as 'EFECTIVO' | 'YAPE' | 'PLIN' | 'TARJETA' | 'TRANSFERENCIA',
    montoRecibido: 0,
    requiereDelivery: false
  };

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.menuService.getConfiguracion().subscribe({
      next: (config) => {
        this.config = config;
        this.cdr.detectChanges();
      },
      error: () => {
        this.config = { precioMenu: 10, precioMenuSinEntrada: 8, costoDescartable: 2, costoDelivery: 2 };
      }
    });

    this.menuService.getMenuDelDia().subscribe({
      next: (menu) => {
        this.menuDelDia = menu;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo cargar el menú.') });
        this.cdr.detectChanges();
      }
    });

    this.menuService.getPlatosCarta().subscribe({
      next: (platos) => {
        this.platosCarta = platos.filter(p => p.activo && p.stock > 0);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error cargando carta:', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar los platos a la carta') });
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTipoComprobante(tipo: 'BOLETA' | 'FACTURA'): void {
    if (this.tipoComprobante === tipo) {
      return;
    }
    this.tipoComprobante = tipo;
    this.clienteDocumento = '';
    this.rucEncontrado = false;
    this.rucEstado = '';
    this.rucError = '';
    this.buscandoRuc = false;
  }

  onDocumentoChange(valor: string): void {
    const max = this.tipoComprobante === 'FACTURA' ? 11 : 8;
    const limpio = (valor || '').replace(/\D/g, '').slice(0, max);
    this.clienteDocumento = limpio;
    this.rucEncontrado = false;
    this.rucEstado = '';
    this.rucError = '';

    if (this.tipoComprobante === 'FACTURA' && limpio.length === 11) {
      this.consultarRuc();
    }
  }

  consultarRuc(): void {
    const ruc = (this.clienteDocumento || '').trim();

    if (!/^\d{11}$/.test(ruc)) {
      this.rucError = 'El RUC debe tener 11 dígitos numéricos';
      this.cdr.detectChanges();
      return;
    }

    if (this.buscandoRuc) {
      return;
    }

    this.buscandoRuc = true;
    this.rucError = '';
    this.rucEncontrado = false;
    this.cdr.detectChanges();

    this.clienteService.consultarRuc(ruc).subscribe({
      next: (data: RucResponse) => {
        this.datosPedidoBase.clienteNombre = data.razonSocial || this.datosPedidoBase.clienteNombre;
        this.rucEstado = data.estado || '';
        this.rucEncontrado = true;
        this.buscandoRuc = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.rucEncontrado = false;
        this.rucEstado = '';
        this.rucError = obtenerMensajeError(err, 'No se pudo consultar el RUC');
        this.buscandoRuc = false;
        this.cdr.detectChanges();
      }
    });
  }

  limpiarRuc(): void {
    this.clienteDocumento = '';
    this.rucEncontrado = false;
    this.rucEstado = '';
    this.rucError = '';
    this.buscandoRuc = false;
  }

  limpiarDatosCliente(): void {
    this.datosPedidoBase.clienteNombre = '';
    this.limpiarRuc();
  }

    //  NUEVO: Solo actualiza los stocks, NO pide la configuración de nuevo
  actualizarStocks() {
    this.menuService.getMenuDelDia().subscribe({
      next: (menu) => {
        this.menuDelDia = menu;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error actualizando stocks del menú:', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron actualizar los stocks del menú') });
        this.cdr.detectChanges();
      }
    });

    this.menuService.getPlatosCarta().subscribe({
      next: (platos) => {
        this.platosCarta = platos.filter(p => p.activo && p.stock > 0);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error actualizando stocks de carta:', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron actualizar los stocks de la carta') });
        this.cdr.detectChanges();
      }
    });
  }

  cambiarModo(modo: 'MENU' | 'CARTA') {
    this.modoVenta = modo;
    this.datosPedidoBase.tipoVenta = modo;
    this.limpiarSeleccion();
  }

  seleccionarEntrada(entrada: PlatoMenuResponse) {
    this.entradaSeleccionada = this.entradaSeleccionada?.id === entrada.id ? null : entrada;
  }

  seleccionarSegundo(plato: PlatoMenuResponse) {
    if (this.segundoSeleccionado?.id === plato.id) {
      this.segundoSeleccionado = null;
      this.presaSeleccionada = null;
    } else {
      this.segundoSeleccionado = plato;
      const presaDefault = plato.presasDisponibles?.find(p => p.porDefecto);
      this.presaSeleccionada = presaDefault || null;
    }
  }

  seleccionarPresa(presa: PresaResponse) {
    this.presaSeleccionada = presa;
  }

  seleccionarBebida(bebida: PlatoMenuResponse) {
    this.bebidaSeleccionada = this.bebidaSeleccionada?.id === bebida.id ? null : bebida;
  }

  seleccionarPlatoCarta(plato: PlatoCarta) {
    this.platoCartaSeleccionado = this.platoCartaSeleccionado?.id === plato.id ? null : plato;
  }

  incrementarCantidad() { if (this.cantidadTemporal < 99) this.cantidadTemporal++; }
  decrementarCantidad() { if (this.cantidadTemporal > 1) this.cantidadTemporal--; }

  requierePresa(): boolean {
    if (this.modoVenta !== 'MENU' || !this.segundoSeleccionado) {
      return false;
    }
    return !!this.segundoSeleccionado.permiteCambioPresa;
  }

  puedeAgregar(): boolean {
    if (this.modoVenta === 'MENU') {
      const presaOk = !this.requierePresa() || !!this.presaSeleccionada;
      return !!(this.segundoSeleccionado && presaOk && this.bebidaSeleccionada);
    } else {
      return !!(this.platoCartaSeleccionado && this.bebidaSeleccionada);
    }
  }

  limpiarSeleccion() {
    this.entradaSeleccionada = null;
    this.segundoSeleccionado = null;
    this.presaSeleccionada = null;
    this.bebidaSeleccionada = null;
    this.platoCartaSeleccionado = null;
    this.observacionTemporal = '';
    this.cantidadTemporal = 1;
  }

  agregarAlCarrito() {
    if (!this.puedeAgregar()) {
      this.messageService.add({ 
        severity: 'warn', 
        summary: 'Faltan datos', 
        detail: this.modoVenta === 'MENU' ? 'Debes seleccionar el segundo, la presa (si aplica) y la bebida' : 'Debes seleccionar un plato a la carta y una bebida' 
      });
      return;
    }

    if (this.modoVenta === 'MENU') {
      const precioBase = this.entradaSeleccionada
        ? (this.config?.precioMenu ?? 0)
        : (this.config?.precioMenuSinEntrada ?? this.config?.precioMenu ?? 0);
      const adicionalPresa = this.presaSeleccionada?.precioAdicional ?? 0;

      const item: CarritoItem = {
        id: this.nextItemId++,
        platoId: this.segundoSeleccionado!.id,
        nombrePlato: this.segundoSeleccionado!.nombre,
        presaId: this.presaSeleccionada?.id,
        nombrePresa: this.presaSeleccionada?.nombre,
        entradaId: this.entradaSeleccionada?.id ?? null,
        nombreEntrada: this.entradaSeleccionada?.nombre,
        bebidaId: this.bebidaSeleccionada?.id,
        nombreBebida: this.bebidaSeleccionada?.nombre,
        cantidad: this.cantidadTemporal,
        precioUnitario: precioBase + adicionalPresa,
        observacion: this.observacionTemporal || undefined
      };
      this.carrito.push(item);
      this.messageService.add({ severity: 'success', summary: 'Agregado', detail: `${this.cantidadTemporal}x Menú de ${this.segundoSeleccionado!.nombre}` });
    } else {
      const item: CarritoItem = {
        id: this.nextItemId++,
        platoCartaId: this.platoCartaSeleccionado!.id,
        nombrePlato: this.platoCartaSeleccionado!.nombre,
        bebidaId: this.bebidaSeleccionada?.id,
        nombreBebida: this.bebidaSeleccionada?.nombre,
        cantidad: this.cantidadTemporal,
        precioUnitario: this.platoCartaSeleccionado!.precio,
        observacion: this.observacionTemporal || undefined
      };
      this.carrito.push(item);
      this.messageService.add({ severity: 'success', summary: 'Agregado', detail: `${this.cantidadTemporal}x ${this.platoCartaSeleccionado!.nombre}` });
    }

    this.limpiarSeleccion();
  }

  eliminarItem(index: number) { this.carrito.splice(index, 1); }
  incrementarItem(index: number) { if (this.carrito[index].cantidad < 99) this.carrito[index].cantidad++; }
  decrementarItem(index: number) { if (this.carrito[index].cantidad > 1) this.carrito[index].cantidad--; }

  get totalItems(): number { return this.carrito.reduce((sum, item) => sum + item.cantidad, 0); }
  get subtotal(): number { return this.carrito.reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0); }
  get segundosEnCarrito(): number { return this.carrito.reduce((sum, item) => sum + (item.platoId ? item.cantidad : 0), 0); }
  get costoDescartable(): number {
    return (this.datosPedidoBase.tipo === 'LLEVAR' && this.modoVenta === 'MENU')
      ? (this.segundosEnCarrito * (this.config?.costoDescartable ?? 0))
      : 0;
  }
  get costoDelivery(): number {
    return (this.datosPedidoBase.tipo === 'LLEVAR' && this.datosPedidoBase.requiereDelivery)
      ? (this.config?.costoDelivery ?? 0)
      : 0;
  }
  get total(): number { return this.subtotal + this.costoDescartable + this.costoDelivery; }

  puedeConfirmar(): boolean {
    if (this.carrito.length === 0) return false;
    if (this.datosPedidoBase.metodoPago === 'EFECTIVO') {
      return this.datosPedidoBase.montoRecibido >= this.total;
    }
    return true;
  }

  confirmarPedido() {
    if (this.guardandoPedido) {
      return;
    }

    if (!this.puedeConfirmar()) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Verifica el monto recibido.' });
      return;
    }

  if (this.tipoComprobante === 'FACTURA') {
    if (!/^\d{11}$/.test(this.clienteDocumento.trim())) {
      this.messageService.add({ severity: 'warn', summary: 'Factura', detail: 'Ingresa un RUC válido de 11 dígitos.' });
      return;
    }
    if (!this.datosPedidoBase.clienteNombre.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Factura', detail: 'La razón social es obligatoria.' });
      return;
    }
  } else if (this.clienteDocumento.trim() && !/^\d{8}$/.test(this.clienteDocumento.trim())) {
    this.messageService.add({ severity: 'warn', summary: 'Boleta', detail: 'El DNI debe tener 8 dígitos.' });
    return;
  }

  const detallesParaBackend: PedidoDetalleRequest[] = this.carrito.map(item => ({
    platoId: item.platoId,
    catalogoPlatoCartaId: item.platoCartaId, //  Importante para CARTA
    presaId: item.presaId,
    entradaId: item.entradaId ?? null,
    bebidaId: item.bebidaId,
    cantidad: item.cantidad,
    precioUnitario: item.precioUnitario,
    observacion: item.observacion
  }));

  const pedidoFinal: PedidoRequest = { 
    ...this.datosPedidoBase, 
    clienteNombre: this.datosPedidoBase.clienteNombre.trim() || undefined,
    tipoComprobante: this.tipoComprobante,
    conceptoComprobante: this.conceptoComprobante,
    clienteDocumento: this.clienteDocumento.trim() || undefined,
    tipoVenta: this.modoVenta, //  ¡ESTA ES LA LÍNEA MÁGICA! Sobrescribe el 'MENU' por defecto
    detalles: detallesParaBackend 
  };

  this.guardandoPedido = true;
  this.cdr.detectChanges();

  this.pedidoService.crearPedido(pedidoFinal).subscribe({
    next: (pedido) => {
      this.guardandoPedido = false;
      this.messageService.add({
        severity: 'success', 
        summary: '¡Pedido Creado!', 
        detail: `Pedido #${pedido.id} | Total: S/${pedido.total} | Vuelto: S/${pedido.vuelto}`
      });

      this.pedidoComprobante = pedido;
      this.modalComprobanteVisible = true;

      this.carrito = [];
      this.datosPedidoBase.tipo = 'MESA';
      this.datosPedidoBase.metodoPago = 'EFECTIVO';
      this.datosPedidoBase.montoRecibido = 0;
      this.datosPedidoBase.requiereDelivery = false;
      this.tipoComprobante = 'BOLETA';
      this.conceptoComprobante = 'DETALLADO';
      this.limpiarDatosCliente();
      this.limpiarSeleccion();
      
      this.cargarDatos(); // Recargar stocks
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.guardandoPedido = false;
      console.error('Error del backend:', err);
      this.messageService.add({ 
        severity: 'error', 
        summary: 'Error', 
        detail: obtenerMensajeError(err, 'No se pudo crear el pedido') 
      });
      this.cdr.detectChanges();
    }
  });
}
}