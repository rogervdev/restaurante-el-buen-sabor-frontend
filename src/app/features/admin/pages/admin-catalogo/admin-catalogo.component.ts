import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PresaService, Presa } from '../../../../core/services/presa.service';
import { PlatoMenuService, PlatoMenu } from '../../../../core/services/plato-menu.service';
import { MenuDiaService, ConfigurarMenuDiaRequest } from '../../../../core/services/menu-dia.service';
import { MenuService, ConfiguracionRequest } from '../../../../core/services/menu.service';
import { PlatoCartaService, PlatoCarta, PlatoCartaRequest } from '../../../../core/services/plato-carta.service';
import { AppIconComponent } from '../../../../shared/components/app-icon/app-icon.component';
import { obtenerMensajeError } from '../../../../core/utils/error.util';

@Component({
  selector: 'app-admin-catalogo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DialogModule,
    ButtonModule,
    ToastModule,
    ConfirmDialogModule,
    AppIconComponent
  ],
  providers: [MessageService, ConfirmationService],
  template: `
    <p-toast position="top-right"></p-toast>
    <p-confirmdialog></p-confirmdialog>

    <div class="container">
      <header class="header">
        <div class="header-title">
          <span class="header-icon"><app-icon name="box" [size]="24"></app-icon></span>
          <div>
            <h1 class="title">Panel de Administración</h1>
            <p class="subtitle">Gestiona el catálogo y el menú del día</p>
          </div>
        </div>
      </header>

      <!-- PESTAÑAS PRINCIPALES -->
      <div class="tabs">
        <button class="tab" [class.active]="tabActiva === 'presas'" (click)="cambiarTab('presas')">
          <app-icon name="drumstick" [size]="16"></app-icon><span>Presas</span>
        </button>
        <button class="tab" [class.active]="tabActiva === 'menu'" (click)="cambiarTab('menu')">
          <app-icon name="bowl" [size]="16"></app-icon><span>Platos del Menú</span>
        </button>
        <button class="tab" [class.active]="tabActiva === 'carta'" (click)="cambiarTab('carta')">
          <app-icon name="plate" [size]="16"></app-icon><span>Platos a la Carta</span>
        </button>
        <button class="tab" [class.active]="tabActiva === 'configurar'" (click)="cambiarTab('configurar')">
          <app-icon name="calendar" [size]="16"></app-icon><span>Configurar Menú del Día</span>
        </button>
        <button class="tab" [class.active]="tabActiva === 'precios'" (click)="cambiarTab('precios')">
          <app-icon name="money" [size]="16"></app-icon><span>Precios</span>
        </button>
      </div>

      <!-- ═══════════════════════════════════════════════════════════ -->
      <!-- TAB: PRESAS -->
      <!-- ═══════════════════════════════════════════════════════════ -->
      <div class="tab-content" *ngIf="tabActiva === 'presas'">
        <div class="actions-bar">
          <h2 class="section-title">Gestión de Presas</h2>
          <button class="btn-primary" (click)="abrirModalPresa()">
            <app-icon name="plus" [size]="16"></app-icon><span>Nueva Presa</span>
          </button>
        </div>
        <div class="table-container">
          <table class="simple-table">
            <thead>
              <tr><th>ID</th><th>Nombre</th><th>Precio Adic.</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let presa of presas">
                <td>{{presa.id}}</td>
                <td><strong>{{presa.nombre}}</strong></td>
                <td>S/ {{presa.precioAdicional.toFixed(2)}}</td>
                <td>
                  <span class="badge" [class.badge-success]="presa.activo" [class.badge-danger]="!presa.activo">
                    {{presa.activo ? 'Activo' : 'Inactivo'}}
                  </span>
                </td>
                <td class="actions-cell">
                  <button class="btn-action btn-edit" (click)="abrirModalPresa(presa)">
                    <app-icon name="pencil" [size]="14"></app-icon><span>Editar</span>
                  </button>
                  <button class="btn-action" [class.btn-deactivate]="presa.activo" [class.btn-activate]="!presa.activo" (click)="confirmarDeshabilitarPresa(presa)">
                    <app-icon [name]="presa.activo ? 'ban' : 'check'" [size]="14"></app-icon>
                    <span>{{ presa.activo ? 'Deshabilitar' : 'Activar' }}</span>
                  </button>
                </td>
              </tr>
              <tr *ngIf="cargando"><td colspan="5" class="empty-row">Cargando presas...</td></tr>
              <tr *ngIf="!cargando && presas.length === 0"><td colspan="5" class="empty-row">No hay presas registradas</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════════════════════ -->
      <!-- TAB: PLATOS DEL MENÚ (CON SUB-PESTAÑAS) -->
      <!-- ═══════════════════════════════════════════════════════════ -->
      <div class="tab-content" *ngIf="tabActiva === 'menu'">
        
        <!-- SUB-PESTAÑAS: Entradas | Segundos | Bebidas -->
        <div class="sub-tabs">
          <button class="sub-tab" [class.active]="subTabMenu === 'ENTRADA'" (click)="cambiarSubTabMenu('ENTRADA')">
            <app-icon name="salad" [size]="15"></app-icon> Entradas <span class="count-badge">{{platosPorTipo('ENTRADA').length}}</span>
          </button>
          <button class="sub-tab" [class.active]="subTabMenu === 'SEGUNDO'" (click)="cambiarSubTabMenu('SEGUNDO')">
            <app-icon name="bowl" [size]="15"></app-icon> Segundos <span class="count-badge">{{platosPorTipo('SEGUNDO').length}}</span>
          </button>
          <button class="sub-tab" [class.active]="subTabMenu === 'BEBIDA'" (click)="cambiarSubTabMenu('BEBIDA')">
            <app-icon name="cup" [size]="15"></app-icon> Bebidas <span class="count-badge">{{platosPorTipo('BEBIDA').length}}</span>
          </button>
        </div>

        <div class="actions-bar">
          <h2 class="section-title">
            {{ subTabMenu === 'ENTRADA' ? 'Gestión de Entradas' : subTabMenu === 'SEGUNDO' ? 'Gestión de Segundos' : 'Gestión de Bebidas' }}
          </h2>
          <button class="btn-primary" (click)="abrirModalPlato()">
            <app-icon name="plus" [size]="16"></app-icon><span>Nuevo {{ getNombreTipo(subTabMenu) }}</span>
          </button>
        </div>

        <div class="table-container">
          <table class="simple-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th *ngIf="subTabMenu === 'SEGUNDO'">Cambio Presa</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let plato of platosPorTipo(subTabMenu)">
                <td>{{plato.id}}</td>
                <td><strong>{{plato.nombre}}</strong></td>
                <td *ngIf="subTabMenu === 'SEGUNDO'">
                  <span class="inline-status">
                    <app-icon [name]="plato.permiteCambioPresa ? 'check' : 'x'" [size]="14"></app-icon>
                    {{plato.permiteCambioPresa ? 'Sí' : 'No'}}
                  </span>
                </td>
                <td>
                  <span class="badge" [class.badge-success]="plato.activo" [class.badge-danger]="!plato.activo">
                    {{plato.activo ? 'Activo' : 'Inactivo'}}
                  </span>
                </td>
                <td class="actions-cell">
                  <button class="btn-action btn-edit" (click)="abrirModalPlato(plato)">
                    <app-icon name="pencil" [size]="14"></app-icon><span>Editar</span>
                  </button>
                  <button class="btn-action" [class.btn-deactivate]="plato.activo" [class.btn-activate]="!plato.activo" (click)="confirmarDeshabilitarPlato(plato)">
                    <app-icon [name]="plato.activo ? 'ban' : 'check'" [size]="14"></app-icon>
                    <span>{{ plato.activo ? 'Deshabilitar' : 'Activar' }}</span>
                  </button>
                </td>
              </tr>
              <tr *ngIf="cargandoPlatos"><td colspan="5" class="empty-row">Cargando platos...</td></tr>
              <tr *ngIf="!cargandoPlatos && platosPorTipo(subTabMenu).length === 0">
                <td colspan="5" class="empty-row">No hay {{ getNombreTipoPlural(subTabMenu) }} registrados</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB: PLATOS A LA CARTA -->
      <div class="tab-content" *ngIf="tabActiva === 'carta'">
        <div class="carta-toolbar">
          <div class="carta-heading">
            <h2 class="section-title">Platos a la Carta</h2>
            <p class="carta-subtitle">Administra los platos disponibles fuera del menú del día.</p>
          </div>
          <button type="button" class="btn-primary" (click)="abrirModalPlatoCarta()">
            <app-icon name="plus" [size]="16"></app-icon>
            <span>Nuevo plato</span>
          </button>
        </div>

        <div class="carta-filters">
          <div class="carta-search">
            <app-icon class="carta-icon" name="search" [size]="16"></app-icon>
            <input
              type="search"
              name="busquedaCarta"
              [(ngModel)]="busquedaCarta"
              autocomplete="off"
              placeholder="Buscar por nombre..." />
          </div>
        </div>

        <div class="table-container">
          <table class="simple-table carta-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="cargandoPlatosCarta">
                <td colspan="5" class="empty-row">
                  <span class="carta-spinner"></span>Cargando platos a la carta...
                </td>
              </tr>

              <ng-container *ngIf="!cargandoPlatosCarta">
                <tr *ngFor="let plato of platosCartaFiltrados">
                  <td><strong>{{ plato.nombre }}</strong></td>
                  <td class="precio-cell">S/ {{ (plato.precio || 0).toFixed(2) }}</td>
                  <td>
                    <span
                      class="stock-pill"
                      [class.stock-empty]="plato.stock === 0"
                      [class.stock-low]="plato.stock > 0 && plato.stock <= 5">
                      {{ plato.stock === 0 ? 'Agotado' : plato.stock }}
                    </span>
                  </td>
                  <td>
                    <span class="badge" [class.badge-success]="plato.activo" [class.badge-danger]="!plato.activo">
                      {{ plato.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="actions-cell">
                    <button type="button" class="btn-action btn-edit" (click)="abrirModalPlatoCarta(plato)">
                      <app-icon name="pencil" [size]="14"></app-icon>
                      <span>Editar</span>
                    </button>
                    <button type="button" class="btn-action btn-delete" (click)="eliminarPlatoCarta(plato)">
                      <app-icon name="trash" [size]="14"></app-icon>
                      <span>Eliminar</span>
                    </button>
                  </td>
                </tr>

                <tr *ngIf="platosCartaFiltrados.length === 0">
                  <td colspan="5" class="empty-row">No se encontraron platos a la carta</td>
                </tr>
              </ng-container>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════════════════════ -->
      <!-- TAB: CONFIGURAR MENÚ DEL DÍA -->
      <!-- ═══════════════════════════════════════════════════════════ -->
      <div class="tab-content" *ngIf="tabActiva === 'configurar'">
        <div class="configurar-header">
          <div>
            <h2 class="section-title"><app-icon name="calendar" [size]="20"></app-icon> Configurar Menú del Día</h2>
            <p class="configurar-subtitle">Solo aparecen los platos y presas <strong>ACTIVOS</strong> del catálogo.</p>
          </div>
          <button class="btn-primary btn-large" (click)="publicarMenuDia()" [disabled]="procesandoConfiguracion || cargandoConfiguracion">
            <app-icon [name]="procesandoConfiguracion ? 'clock' : 'rocket'" [size]="17"></app-icon>
            <span>{{procesandoConfiguracion ? 'Publicando...' : 'Publicar Menú de Hoy'}}</span>
          </button>
        </div>

        <!-- Indicador de carga -->
        <div class="loading-config" *ngIf="cargandoConfiguracion">
          <span class="loading-spinner"></span>
          <div>
            <strong>Cargando configuración del menú...</strong>
            <p>Obteniendo platos, presas y la configuración de hoy.</p>
          </div>
        </div>

        <ng-container *ngIf="!cargandoConfiguracion">
        <!-- Sección: Entradas Activas -->
        <div class="configurar-section">
          <h3 class="subsection-title"><app-icon name="salad" [size]="17"></app-icon> Entradas Activas</h3>
          <div class="platos-config-grid" *ngIf="platosMenuActivosEntradas.length > 0; else sinEntradas">
            <div *ngFor="let plato of platosMenuActivosEntradas" class="plato-config-item">
              <label class="plato-config-checkbox">
                <input type="checkbox" [checked]="isPlatoSeleccionado(plato.id)" (change)="togglePlato(plato.id)">
                <span class="plato-config-nombre">{{plato.nombre}}</span>
              </label>
              <div class="plato-config-stock" *ngIf="isPlatoSeleccionado(plato.id)">
                <label>Stock:</label>
                <input type="number" [(ngModel)]="platosStockMap[plato.id]" min="0" class="stock-input">
              </div>
            </div>
          </div>
          <ng-template #sinEntradas>
            <div class="empty-helper">No hay entradas activas. Actívalas en la pestaña "Platos del Menú".</div>
          </ng-template>
        </div>

        <!-- Sección: Segundos Activos -->
        <div class="configurar-section">
          <h3 class="subsection-title"><app-icon name="bowl" [size]="17"></app-icon> Segundos Activos</h3>
          <div class="platos-config-grid" *ngIf="platosMenuActivosSegundos.length > 0; else sinSegundos">
            <div *ngFor="let plato of platosMenuActivosSegundos" class="plato-config-item">
              <label class="plato-config-checkbox">
                <input type="checkbox" [checked]="isPlatoSeleccionado(plato.id)" (change)="togglePlato(plato.id)">
                <span class="plato-config-nombre">{{plato.nombre}}</span>
                <span class="tag-presa" *ngIf="plato.permiteCambioPresa"><app-icon name="drumstick" [size]="13"></app-icon> Permite cambio</span>
              </label>
              <div class="plato-config-stock" *ngIf="isPlatoSeleccionado(plato.id)">
                <label>Stock:</label>
                <input type="number" [(ngModel)]="platosStockMap[plato.id]" min="0" class="stock-input">
              </div>
            </div>
          </div>
          <ng-template #sinSegundos>
            <div class="empty-helper">No hay segundos activos.</div>
          </ng-template>
        </div>

        <!-- Sección: Bebidas Activas -->
        <div class="configurar-section">
          <h3 class="subsection-title"><app-icon name="cup" [size]="17"></app-icon> Bebidas Activas</h3>
          <div class="platos-config-grid" *ngIf="platosMenuActivosBebidas.length > 0; else sinBebidas">
            <div *ngFor="let plato of platosMenuActivosBebidas" class="plato-config-item">
              <label class="plato-config-checkbox">
                <input type="checkbox" [checked]="isPlatoSeleccionado(plato.id)" (change)="togglePlato(plato.id)">
                <span class="plato-config-nombre">{{plato.nombre}}</span>
              </label>
              <div class="plato-config-stock" *ngIf="isPlatoSeleccionado(plato.id)">
                <label>Stock:</label>
                <input type="number" [(ngModel)]="platosStockMap[plato.id]" min="0" class="stock-input">
              </div>
            </div>
          </div>
          <ng-template #sinBebidas>
            <div class="empty-helper">No hay bebidas activas.</div>
          </ng-template>
        </div>

        <!-- Sección: Presas Activas -->
        <div class="configurar-section">
          <h3 class="subsection-title"><app-icon name="drumstick" [size]="17"></app-icon> Presas Activas</h3>
          <div class="presas-config-grid" *ngIf="presasActivas.length > 0; else sinPresas">
            <div *ngFor="let presa of presasActivas" class="presa-config-item">
              <label class="presa-config-checkbox">
                <input type="checkbox" [checked]="isPresaDiaSeleccionada(presa.id)" (change)="togglePresaDia(presa.id)">
                <span class="presa-config-nombre">{{presa.nombre}}</span>
                <span class="presa-config-precio">+ S/ {{presa.precioAdicional.toFixed(2)}}</span>
              </label>
              <div class="presa-config-stock" *ngIf="isPresaDiaSeleccionada(presa.id)">
                <label>Stock:</label>
                <input type="number" [(ngModel)]="presasStockMap[presa.id]" min="0" class="stock-input">
              </div>
            </div>
          </div>
          <ng-template #sinPresas>
            <div class="empty-helper">No hay presas activas.</div>
          </ng-template>
        </div>

        <!-- Resumen -->
        <div class="resumen-config" *ngIf="platosSeleccionadosIds.length > 0 || presasDiaSeleccionadasIds.length > 0">
          <h3 class="resumen-title"><app-icon name="chart" [size]="18"></app-icon> Resumen de la Configuración</h3>
          <div class="resumen-stats">
            <div class="stat-card">
              <span class="stat-number">{{platosSeleccionadosIds.length}}</span>
              <span class="stat-label">Platos</span>
            </div>
            <div class="stat-card">
              <span class="stat-number">{{presasDiaSeleccionadasIds.length}}</span>
              <span class="stat-label">Presas</span>
            </div>
            <div class="stat-card">
              <span class="stat-number">{{totalStockPlatos}}</span>
              <span class="stat-label">Porciones Totales</span>
            </div>
          </div>
        </div>
        </ng-container>
      </div>

      <!-- ═══════════════════════════════════════════════════════════ -->
      <!-- TAB: PRECIOS / CONFIGURACIÓN -->
      <!-- ═══════════════════════════════════════════════════════════ -->
      <div class="tab-content" *ngIf="tabActiva === 'precios'">
        <div class="precios-card">
          <div class="precios-header">
            <div>
              <h2 class="section-title">Configuración de Precios</h2>
              <p class="configurar-subtitle">Estos precios se aplican a los nuevos pedidos.</p>
            </div>
          </div>

          <div class="loading-config" *ngIf="cargandoPrecios">
            <span class="loading-spinner"></span>
            <div>
              <strong>Cargando precios...</strong>
              <p>Obteniendo la configuración actual del restaurante.</p>
            </div>
          </div>

          <form *ngIf="!cargandoPrecios" autocomplete="off" (ngSubmit)="guardarPrecios()">
            <div class="precios-grid">
              <div class="form-group">
                <label class="form-label">Precio Menú Completo (S/) *</label>
                <input type="number" name="precioMenu" [(ngModel)]="configuracionForm.precioMenu" class="form-input" min="0" step="0.01" placeholder="0.00" />
              </div>
              <div class="form-group">
                <label class="form-label">Precio Menú sin Entrada (S/) *</label>
                <input type="number" name="precioMenuSinEntrada" [(ngModel)]="configuracionForm.precioMenuSinEntrada" class="form-input" min="0" step="0.01" placeholder="0.00" />
              </div>
              <div class="form-group">
                <label class="form-label">Costo de Taper / Descartable (S/) *</label>
                <input type="number" name="costoDescartable" [(ngModel)]="configuracionForm.costoDescartable" class="form-input" min="0" step="0.01" placeholder="0.00" />
              </div>
              <div class="form-group">
                <label class="form-label">Costo de Delivery (S/) *</label>
                <input type="number" name="costoDelivery" [(ngModel)]="configuracionForm.costoDelivery" class="form-input" min="0" step="0.01" placeholder="0.00" />
              </div>
            </div>

            <div class="dialog-footer">
              <button type="submit" class="btn-primary" [disabled]="guardandoPrecios">
                {{ guardandoPrecios ? 'Guardando...' : 'Guardar precios' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- MODAL: Presa -->
    <p-dialog [(visible)]="modalPresaVisible" [header]="presaSeleccionada ? 'Editar Presa' : 'Nueva Presa'" [modal]="true" [style]="{ width: '450px' }" [draggable]="false" [resizable]="false">
      <div class="form-group">
        <label class="form-label">Nombre de la presa *</label>
        <input type="text" name="nombre" [(ngModel)]="presaForm.nombre" class="form-input" placeholder="Ej: Seco de pollo" />
      </div>
      <div class="form-group">
        <label class="form-label">Precio adicional (S/) *</label>
        <input type="number" name="precioAdicional" [(ngModel)]="presaForm.precioAdicional" class="form-input" min="0" step="0.01" placeholder="0.00" />
      </div>
      <div class="dialog-footer">
        <button class="btn-secondary" (click)="modalPresaVisible = false">Cancelar</button>
        <button class="btn-primary" (click)="guardarPresa()" [disabled]="!presaForm.nombre">{{presaSeleccionada ? 'Actualizar' : 'Crear'}}</button>
      </div>
    </p-dialog>

    <!-- MODAL: Plato del Menú (con tipo automático) -->
    <p-dialog [(visible)]="modalPlatoVisible" [header]="platoSeleccionado ? 'Editar ' + getNombreTipo(platoForm.tipoMenu) : 'Nuevo ' + getNombreTipo(subTabMenu)" [modal]="true" [style]="{ width: '500px' }" [draggable]="false" [resizable]="false">
      <div class="form-group">
        <label class="form-label">Nombre del plato *</label>
        <input type="text" name="nombre" [(ngModel)]="platoForm.nombre" class="form-input" placeholder="Ej: Frejoles" />
      </div>

      <!-- Si es NUEVO plato: el tipo se fija según la sub-pestaña (solo informativo) -->
      <div class="form-group" *ngIf="!platoSeleccionado">
        <label class="form-label">Tipo de plato</label>
        <div class="tipo-readonly">
          <span class="badge badge-info">{{getNombreTipo(subTabMenu)}}</span>
          <span class="hint-text">Se asignará automáticamente según la pestaña activa.</span>
        </div>
      </div>

      <!-- Si es EDICIÓN: el tipo se puede cambiar -->
      <div class="form-group" *ngIf="platoSeleccionado">
        <label class="form-label">Tipo de plato *</label>
        <select name="tipoMenu" [(ngModel)]="platoForm.tipoMenu" class="form-input">
          <option value="ENTRADA">Entrada</option>
          <option value="SEGUNDO">Segundo</option>
          <option value="BEBIDA">Bebida</option>
        </select>
      </div>

      <!-- Checkbox de cambio de presa (solo si es SEGUNDO) -->
      <div class="form-group checkbox-group" *ngIf="platoForm.tipoMenu === 'SEGUNDO'">
        <label class="checkbox-label">
          <input type="checkbox" name="permiteCambioPresa" [(ngModel)]="platoForm.permiteCambioPresa" />
          <span>¿Permite cambio de presa?</span>
        </label>
      </div>

      <!-- Selector de presas (solo si es SEGUNDO y permite cambio) -->
      <div class="form-group" *ngIf="platoForm.tipoMenu === 'SEGUNDO' && platoForm.permiteCambioPresa">
        <label class="form-label">Selecciona las presas disponibles:</label>
        <p class="helper-text"><app-icon name="lightbulb" [size]="14"></app-icon> La primera presa que marques será la opción por defecto.</p>
        <div class="presas-list">
          <label *ngFor="let presa of presasActivas" class="presa-checkbox">
            <input type="checkbox" [checked]="isPresaSelected(presa.id)" (change)="togglePresa(presa.id)">
            <span>{{presa.nombre}}</span>
            <span class="precio-tag">+ S/ {{presa.precioAdicional.toFixed(2)}}</span>
          </label>
          <div *ngIf="presasActivas.length === 0" class="empty-helper">No hay presas activas disponibles.</div>
        </div>
      </div>

      <div class="dialog-footer">
        <button class="btn-secondary" (click)="modalPlatoVisible = false">Cancelar</button>
        <button class="btn-primary" (click)="guardarPlato()" [disabled]="!platoForm.nombre">
          {{platoSeleccionado ? 'Actualizar' : 'Crear'}}
        </button>
      </div>
    </p-dialog>

    <!-- MODAL: Plato a la Carta -->
    <p-dialog
      [(visible)]="modalPlatoCartaVisible"
      [header]="platoCartaSeleccionado ? 'Editar plato a la carta' : 'Nuevo plato a la carta'"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      position="center"
      [style]="{ width: '620px', maxWidth: '95vw' }">
      <form autocomplete="off" (ngSubmit)="guardarPlatoCarta()" class="carta-form">
        <div class="carta-form-grid">
          <div class="form-group carta-field-full">
            <label class="form-label">Nombre *</label>
            <input
              type="text"
              name="nombreCarta"
              [(ngModel)]="platoCartaForm.nombre"
              class="form-input"
              autocomplete="off"
              placeholder="Ej: Lomo saltado" />
          </div>

          <div class="form-group">
            <label class="form-label">Precio (S/) *</label>
            <input
              type="number"
              name="precioCarta"
              [(ngModel)]="platoCartaForm.precio"
              class="form-input"
              min="0.01"
              step="0.01"
              placeholder="0.00" />
          </div>

          <div class="form-group">
            <label class="form-label">Stock *</label>
            <input
              type="number"
              name="stockCarta"
              [(ngModel)]="platoCartaForm.stock"
              class="form-input"
              min="0"
              step="1"
              placeholder="0" />
          </div>

          <div class="form-group carta-field-full">
            <label class="switch-label">
              <span>
                <strong>Activo</strong>
                <small>Visible para la toma de pedidos</small>
              </span>
              <span class="switch">
                <input type="checkbox" name="activoCarta" [(ngModel)]="platoCartaForm.activo" />
                <span class="switch-slider"></span>
              </span>
            </label>
          </div>
        </div>

        <div class="dialog-footer">
          <button type="button" class="btn-secondary" (click)="modalPlatoCartaVisible = false">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="guardandoPlatoCarta">
            {{ guardandoPlatoCarta ? 'Guardando...' : (platoCartaSeleccionado ? 'Actualizar' : 'Crear plato') }}
          </button>
        </div>
      </form>
    </p-dialog>
  `,
  styles: [`
    .container { max-width: 1400px; margin: 0 auto; padding: 2rem; }
    .header { margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid #eaeaea; }
    .title { font-size: 1.75rem; font-weight: 600; margin: 0 0 0.25rem 0; }
    .subtitle { font-size: 0.9rem; color: #666; margin: 0; }
    .tabs { display: flex; gap: 0.5rem; margin-bottom: 2rem; border-bottom: 2px solid #e5e5e5; flex-wrap: wrap; }
    .tab { padding: 0.85rem 1.5rem; border: none; background: transparent; cursor: pointer; font-size: 0.95rem; font-weight: 500; color: #666; border-bottom: 3px solid transparent; margin-bottom: -2px; transition: all 0.2s; font-family: inherit; }
    .tab:hover { color: #1a1a1a; }
    .tab.active { color: #16a34a; border-bottom-color: #16a34a; font-weight: 600; }
    .welcome-message { text-align: center; padding: 4rem 2rem; background: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1; }
    .welcome-icon { font-size: 3rem; margin-bottom: 1rem; }
    .welcome-message h3 { margin: 0 0 0.5rem 0; color: #1a1a1a; }
    .welcome-message p { margin: 0; color: #64748b; }
    .actions-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .section-title { font-size: 1.25rem; font-weight: 600; margin: 0; }
    .btn-primary { background: #1a1a1a; color: #fff; border: none; padding: 0.65rem 1.25rem; border-radius: 8px; cursor: pointer; font-weight: 500; font-size: 0.9rem; transition: all 0.2s; font-family: inherit; }
    .btn-primary:hover:not(:disabled) { background: #000; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-secondary { background: #f5f5f5; color: #666; border: none; padding: 0.65rem 1.25rem; border-radius: 8px; cursor: pointer; font-weight: 500; font-size: 0.9rem; transition: all 0.2s; font-family: inherit; }
    .btn-secondary:hover { background: #e5e5e5; }
    .table-container { background: #fff; border-radius: 12px; border: 1px solid #e5e5e5; overflow: hidden; }
    .simple-table { width: 100%; border-collapse: collapse; }
    .simple-table th { background: #fafafa; padding: 1rem; text-align: left; font-size: 0.85rem; font-weight: 600; color: #666; text-transform: uppercase; border-bottom: 2px solid #e5e5e5; }
    .simple-table td { padding: 1rem; border-bottom: 1px solid #f0f0f0; font-size: 0.95rem; vertical-align: middle; }
    .simple-table tr:hover { background: #fafafa; }
    .empty-row { text-align: center; padding: 2rem !important; color: #999; }
    .badge { padding: 0.35rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; display: inline-block; }
    .badge-success { background: #f0fdf4; color: #16a34a; }
    .badge-danger { background: #fef2f2; color: #dc2626; }
    .badge-info { background: #eff6ff; color: #1d4ed8; }
    .actions-cell { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .btn-action { border: none; padding: 0.5rem 0.85rem; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 500; transition: all 0.2s; font-family: inherit; display: flex; align-items: center; gap: 0.35rem; }
    .btn-edit { background: #fef3c7; color: #92400e; }
    .btn-edit:hover { background: #fde68a; }
    .btn-deactivate { background: #fee2e2; color: #991b1b; }
    .btn-deactivate:hover { background: #fecaca; }
    .btn-activate { background: #dcfce7; color: #166534; }
    .btn-activate:hover { background: #bbf7d0; }
    .empty-tab { text-align: center; padding: 4rem 2rem; background: #fafafa; border-radius: 12px; border: 2px dashed #e5e5e5; }
    .empty-icon { font-size: 3rem; margin-bottom: 1rem; }
    .empty-tab h3 { margin: 0 0 0.5rem 0; color: #1a1a1a; }
    .empty-tab p { margin: 0; color: #666; }
    .form-group { margin-bottom: 1.25rem; }
    .form-label { display: block; font-size: 0.85rem; font-weight: 600; color: #333; margin-bottom: 0.5rem; }
    .form-input { width: 100%; padding: 0.65rem 0.85rem; border: 1px solid #e5e5e5; border-radius: 8px; font-size: 0.95rem; font-family: inherit; box-sizing: border-box; }
    .form-input:focus { outline: none; border-color: #16a34a; }
    .dialog-footer { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.5rem; }
    .checkbox-group { display: flex; align-items: center; margin-top: 1rem; }
    .checkbox-label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.95rem; font-weight: 500; color: #333; }
    .checkbox-label input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }
    .helper-text { font-size: 0.8rem; color: #666; margin-top: -0.5rem; margin-bottom: 0.75rem; font-style: italic; }
    .presas-list { display: flex; flex-direction: column; gap: 0.5rem; max-height: 200px; overflow-y: auto; border: 1px solid #e5e5e5; border-radius: 8px; padding: 0.75rem; background: #fafafa; }
    .presa-checkbox { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem; background: #fff; border-radius: 6px; border: 1px solid #e5e5e5; cursor: pointer; transition: all 0.2s; }
    .presa-checkbox:hover { border-color: #16a34a; background: #f0fdf4; }
    .presa-checkbox input[type="checkbox"] { width: 16px; height: 16px; cursor: pointer; }
    .precio-tag { margin-left: auto; font-size: 0.8rem; color: #16a34a; font-weight: 600; }
    .empty-helper { text-align: center; color: #999; font-size: 0.85rem; padding: 1rem; }

    /* ═══════════════════════════════════════════════════════════ */
    /* NUEVOS ESTILOS: Sub-pestañas dentro de Platos del Menú */
    /* ═══════════════════════════════════════════════════════════ */
    .sub-tabs { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; background: #f8fafc; padding: 0.5rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .sub-tab { flex: 1; padding: 0.75rem 1rem; border: none; background: transparent; cursor: pointer; font-size: 0.9rem; font-weight: 500; color: #64748b; border-radius: 8px; transition: all 0.2s; font-family: inherit; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
    .sub-tab:hover { background: #fff; color: #1a1a1a; }
    .sub-tab.active { background: #fff; color: #16a34a; box-shadow: 0 2px 4px rgba(0,0,0,0.05); font-weight: 600; }
    .count-badge { background: #e2e8f0; color: #475569; padding: 0.15rem 0.5rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .sub-tab.active .count-badge { background: #dcfce7; color: #166534; }

    .tipo-readonly { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; }
    .hint-text { font-size: 0.8rem; color: #64748b; font-style: italic; }
    .tag-presa { background: #fef3c7; color: #92400e; padding: 0.15rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600; margin-left: 0.5rem; }

    /* ═══════════════════════════════════════════════════════════ */
    /* ESTILOS: Configurar Menú del Día */
    /* ═══════════════════════════════════════════════════════════ */
    .configurar-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; padding: 1.5rem; background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border-radius: 12px; border: 1px solid #bbf7d0; }
    .configurar-subtitle { margin: 0.5rem 0 0 0; color: #166534; font-size: 0.9rem; }
    .btn-large { padding: 0.85rem 1.75rem; font-size: 1rem; font-weight: 600; }
    .loading-config { display: flex; align-items: center; gap: 1rem; padding: 1.5rem; background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; margin-bottom: 1.5rem; }
    .loading-spinner { width: 28px; height: 28px; border: 3px solid #e5e7eb; border-top-color: #16a34a; border-radius: 50%; animation: config-spin 0.8s linear infinite; flex-shrink: 0; }
    .loading-config strong { display: block; font-size: 0.95rem; color: #0f172a; }
    .loading-config p { margin: 0.2rem 0 0; font-size: 0.82rem; color: #64748b; }
    @keyframes config-spin { to { transform: rotate(360deg); } }
    .configurar-section { margin-bottom: 1.5rem; padding: 1.5rem; background: #fff; border-radius: 12px; border: 1px solid #e5e5e5; }
    .subsection-title { font-size: 1.1rem; font-weight: 600; margin: 0 0 1rem 0; color: #1a1a1a; }
    .platos-config-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.75rem; }
    .plato-config-item { background: #fafafa; padding: 0.75rem; border-radius: 6px; border: 1px solid #e5e5e5; }
    .plato-config-checkbox { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-weight: 500; flex-wrap: wrap; }
    .plato-config-checkbox input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }
    .plato-config-nombre { font-size: 0.95rem; }
    .plato-config-stock { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; padding-left: 1.5rem; }
    .plato-config-stock label { font-size: 0.85rem; color: #666; font-weight: 500; }
    .stock-input { width: 80px; padding: 0.4rem 0.6rem; border: 1px solid #e5e5e5; border-radius: 6px; font-size: 0.9rem; text-align: center; }
    .stock-input:focus { outline: none; border-color: #16a34a; }
    .presas-config-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.75rem; }
    .presa-config-item { background: #fafafa; padding: 0.75rem; border-radius: 6px; border: 1px solid #e5e5e5; }
    .presa-config-checkbox { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; flex-wrap: wrap; }
    .presa-config-checkbox input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }
    .presa-config-nombre { font-weight: 500; font-size: 0.95rem; }
    .presa-config-precio { font-size: 0.8rem; color: #16a34a; font-weight: 600; margin-left: auto; }
    .presa-config-stock { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; padding-left: 1.5rem; }
    .presa-config-stock label { font-size: 0.85rem; color: #666; font-weight: 500; }
    .resumen-config { margin-top: 2rem; padding: 1.5rem; background: #eff6ff; border-radius: 12px; border: 1px solid #bfdbfe; }
    .resumen-title { font-size: 1.1rem; font-weight: 600; margin: 0 0 1rem 0; color: #1e40af; }
    .resumen-stats { display: flex; gap: 1.5rem; flex-wrap: wrap; }
    .stat-card { background: #fff; padding: 1rem 1.5rem; border-radius: 8px; border: 1px solid #bfdbfe; display: flex; flex-direction: column; align-items: center; min-width: 120px; }
    .stat-number { font-size: 1.75rem; font-weight: 700; color: #1e40af; }
    .stat-label { font-size: 0.8rem; color: #64748b; text-transform: uppercase; font-weight: 600; margin-top: 0.25rem; }

    /* ═══════════════════════════════════════════════════════════ */
    /* PRECIOS / CONFIGURACIÓN */
    /* ═══════════════════════════════════════════════════════════ */
    .precios-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 1.5rem; }
    .precios-header { margin-bottom: 1.5rem; }
    .precios-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .precios-grid .form-group { margin-bottom: 0; }
    .precios-card .dialog-footer { margin-top: 1.5rem; }
    @media (max-width: 700px) { .precios-grid { grid-template-columns: 1fr; } }

    /* ═══════════════════════════════════════════════════════════ */
    /* PLATOS A LA CARTA */
    /* ═══════════════════════════════════════════════════════════ */
    .carta-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .carta-heading { display: flex; flex-direction: column; gap: 0.2rem; }
    .carta-subtitle { margin: 0; font-size: 0.88rem; color: #64748b; }
    .carta-btn-icon { width: 16px; height: 16px; }
    .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; }
    .carta-filters { display: flex; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap; }
    .carta-search { position: relative; flex: 1 1 280px; max-width: 420px; }
    .carta-search input { width: 100%; box-sizing: border-box; padding: 0.65rem 0.85rem 0.65rem 2.35rem; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.88rem; font-family: inherit; background: #fff; }
    .carta-search input:focus { outline: none; border-color: #16a34a; box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12); }
    .carta-search .carta-icon { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: #94a3b8; pointer-events: none; }
    .carta-table { min-width: 880px; }
    .precio-cell { font-weight: 700; color: #16a34a; white-space: nowrap; }
    .stock-pill { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: #f1f5f9; color: #475569; }
    .stock-low { background: #fef3c7; color: #92400e; }
    .stock-empty { background: #fee2e2; color: #b91c1c; }
    .carta-action-icon { width: 14px; height: 14px; }
    .btn-delete { background: #fee2e2; color: #991b1b; }
    .btn-delete:hover { background: #fecaca; }
    .carta-spinner { display: inline-block; width: 16px; height: 16px; border: 2px solid #e5e7eb; border-top-color: #16a34a; border-radius: 50%; animation: carta-spin 0.8s linear infinite; vertical-align: middle; margin-right: 0.5rem; }
    @keyframes carta-spin { to { transform: rotate(360deg); } }
    .carta-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .carta-field-full { grid-column: 1 / -1; }
    .carta-form .form-group { margin-bottom: 0; }
    .switch-label { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.85rem 1rem; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; cursor: pointer; }
    .switch-label strong { display: block; font-size: 0.88rem; color: #0f172a; }
    .switch-label small { display: block; margin-top: 0.15rem; font-size: 0.75rem; color: #64748b; font-weight: 400; }
    .switch { position: relative; display: inline-block; width: 46px; height: 26px; flex-shrink: 0; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .switch-slider { position: absolute; cursor: pointer; inset: 0; background: #cbd5e1; border-radius: 999px; transition: background 0.2s; }
    .switch-slider::before { content: ''; position: absolute; height: 20px; width: 20px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: transform 0.2s; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25); }
    .switch input:checked + .switch-slider { background: #16a34a; }
    .switch input:checked + .switch-slider::before { transform: translateX(20px); }
    @media (max-width: 600px) {
      .carta-form-grid { grid-template-columns: 1fr; }
      .carta-field-full { grid-column: auto; }
    }

    /* ═══════════════════════════════════════════════════════════ */
    /* WARM RESTAURANT THEME OVERRIDES */
    /* ═══════════════════════════════════════════════════════════ */
    .container { color: var(--app-text); }
    .header { border-bottom-color: var(--app-border); }
    .header-title { display: flex; align-items: center; gap: 0.9rem; }
    .header-icon {
      width: 46px; height: 46px; border-radius: 13px;
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--app-accent-soft); color: var(--app-accent); border: 1px solid #FED7AA;
    }
    .title { color: var(--app-text); }
    .subtitle { color: var(--app-muted); }

    .tabs {
      display: flex; gap: 0.5rem; margin-bottom: 2rem; border-bottom: none;
      flex-wrap: nowrap; overflow-x: auto; white-space: nowrap;
      padding-bottom: 0.25rem; scrollbar-width: none;
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tab {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.65rem 1rem; border: 1px solid var(--app-border); border-radius: 999px;
      background: var(--app-surface); color: var(--app-muted);
      font-size: 0.88rem; font-weight: 500; margin-bottom: 0; white-space: nowrap;
      transition: all 0.2s;
    }
    .tab:hover { color: var(--app-accent-hover); border-color: #FED7AA; background: var(--app-accent-soft); }
    .tab.active { background: var(--app-accent-soft); color: var(--app-accent-hover); border-color: var(--app-accent); font-weight: 600; }

    .btn-primary { background: var(--app-accent); color: #fff; border-radius: 10px; }
    .btn-primary:hover:not(:disabled) { background: var(--app-accent-hover); }
    .btn-secondary { background: #F5F5F4; color: var(--app-muted); border-radius: 10px; }
    .btn-secondary:hover { background: #E7E5E4; }

    .table-container { background: var(--app-surface); border-color: var(--app-border); border-radius: var(--app-radius-sm); box-shadow: var(--app-shadow); }
    .simple-table th { background: #F5F5F4; color: var(--app-muted); border-bottom-color: var(--app-border); }
    .simple-table td { border-bottom-color: #F5F5F4; }
    .simple-table tr:hover { background: #FDFCFB; }
    .section-title { display: inline-flex; align-items: center; gap: 0.45rem; color: var(--app-text); }
    .subsection-title { display: inline-flex; align-items: center; gap: 0.45rem; color: var(--app-text); }

    .badge-success { background: var(--app-success-soft); color: var(--app-success); }
    .badge-danger { background: var(--app-danger-soft); color: var(--app-danger); }
    .badge-info { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .btn-edit { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .btn-edit:hover { background: #FFEDD5; }
    .btn-deactivate { background: var(--app-danger-soft); color: var(--app-danger); }
    .btn-deactivate:hover { background: #FEE2E2; }
    .btn-activate { background: var(--app-success-soft); color: var(--app-success); }
    .btn-activate:hover { background: #DCFCE7; }
    .btn-action { display: inline-flex; align-items: center; gap: 0.3rem; }

    .form-label { color: var(--app-text); }
    .form-input { border-color: var(--app-border); border-radius: 9px; color: var(--app-text); background: var(--app-surface); }
    .form-input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.12); }
    .helper-text { color: var(--app-muted); display: inline-flex; align-items: center; gap: 0.35rem; }
    .presas-list { border-color: var(--app-border); background: #FDFCFB; }
    .presa-checkbox { border-color: var(--app-border); }
    .presa-checkbox:hover { border-color: var(--app-accent); background: var(--app-accent-soft); }
    .precio-tag { color: var(--app-accent-hover); }
    .tag-presa { display: inline-flex; align-items: center; gap: 0.3rem; background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .inline-status { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--app-muted); }

    .sub-tabs { background: #F5F5F4; border-color: var(--app-border); }
    .sub-tab { color: var(--app-muted); border-radius: 999px; }
    .sub-tab:hover { background: var(--app-surface); color: var(--app-text); }
    .sub-tab.active { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .count-badge { background: #E7E5E4; color: var(--app-muted); }
    .sub-tab.active .count-badge { background: #FFEDD5; color: var(--app-accent-hover); }

    .configurar-header { background: linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%); border-color: #FED7AA; }
    .configurar-subtitle { color: #9A3412; }
    .configurar-section { border-color: var(--app-border); background: var(--app-surface); }
    .plato-config-item, .presa-config-item { border-color: var(--app-border); background: #FDFCFB; }
    .stock-input { border-color: var(--app-border); }
    .stock-input:focus { border-color: var(--app-accent); }
    .resumen-config { background: var(--app-accent-soft); border-color: #FED7AA; }
    .resumen-title { color: var(--app-accent-hover); display: inline-flex; align-items: center; gap: 0.4rem; }
    .stat-card { border-color: #FED7AA; background: var(--app-surface); }
    .stat-number { color: var(--app-accent-hover); }
    .loading-config { border-color: var(--app-border); background: var(--app-surface); }
    .loading-spinner { border-color: #F5F5F4; border-top-color: var(--app-accent); }
    .loading-config strong { color: var(--app-text); }
    .loading-config p { color: var(--app-muted); }

    .precios-card { border-color: var(--app-border); background: var(--app-surface); box-shadow: var(--app-shadow); }
    .empty-helper { color: var(--app-muted); }

    .carta-subtitle { color: var(--app-muted); }
    .carta-search input { border-color: var(--app-border); border-radius: 9px; }
    .carta-search input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px rgba(217, 93, 57, 0.12); }
    .carta-search .carta-icon { color: var(--app-muted); }
    .precio-cell { color: var(--app-accent-hover); }
    .stock-pill { background: #F5F5F4; color: var(--app-muted); }
    .stock-low { background: var(--app-accent-soft); color: var(--app-accent-hover); }
    .stock-empty { background: var(--app-danger-soft); color: var(--app-danger); }
    .btn-delete { background: var(--app-danger-soft); color: var(--app-danger); }
    .btn-delete:hover { background: #FEE2E2; }
    .carta-spinner { border-color: #F5F5F4; border-top-color: var(--app-accent); }
    .switch-label { border-color: var(--app-border); background: #FDFCFB; }
    .switch input:checked + .switch-slider { background: var(--app-accent); }
    .tipo-readonly { background: #FDFCFB; border-color: var(--app-border); }
    .hint-text { color: var(--app-muted); }
    .checkbox-label { color: var(--app-text); }
    .dialog-footer .btn-primary { background: var(--app-accent); }

    /* ═══════════════════════════════════════════════════════════ */
    /* MOBILE (< 768px) */
    /* ═══════════════════════════════════════════════════════════ */
    @media (max-width: 767px) {
      .container { padding: 1rem; max-width: 100%; }
      .header { padding-bottom: 1rem; }
      .header-title { align-items: flex-start; }
      .actions-bar { flex-direction: column; align-items: stretch; gap: 0.75rem; }
      .actions-bar .btn-primary { width: 100%; justify-content: center; }
      .table-container { overflow-x: auto; width: 100%; max-width: 100%; }
      .simple-table { min-width: 720px; }
      .carta-toolbar { flex-direction: column; align-items: stretch; }
      .carta-toolbar .btn-primary { width: 100%; justify-content: center; }
      .carta-filters { flex-direction: column; }
      .carta-search { max-width: 100%; width: 100%; }
      .carta-table { min-width: 780px; }
      .configurar-header { flex-direction: column; align-items: stretch; gap: 1rem; }
      .configurar-header .btn-large { width: 100%; justify-content: center; }
      .precios-grid { grid-template-columns: 1fr; }
      .carta-form-grid { grid-template-columns: 1fr; }
      .carta-field-full { grid-column: auto; }
      .tabs { max-width: 100%; }
      .tab { flex: 0 0 auto; }
      .sub-tabs { overflow-x: auto; flex-wrap: nowrap; scrollbar-width: none; }
      .sub-tabs::-webkit-scrollbar { display: none; }
      .sub-tab { flex: 0 0 auto; white-space: nowrap; }
      .dialog-footer { flex-direction: column-reverse; }
      .dialog-footer .btn-primary, .dialog-footer .btn-secondary { width: 100%; justify-content: center; }
    }
  `]
})
export class AdminCatalogoComponent implements OnInit {
  private presaService = inject(PresaService);
  private platoMenuService = inject(PlatoMenuService);
  private menuDiaService = inject(MenuDiaService);
  private menuService = inject(MenuService);
  private platoCartaService = inject(PlatoCartaService);
  private messageService = inject(MessageService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  tabActiva: 'presas' | 'menu' | 'carta' | 'configurar' | 'precios' | null = 'presas';
  subTabMenu: 'ENTRADA' | 'SEGUNDO' | 'BEBIDA' = 'ENTRADA'; //  NUEVO: sub-pestaña
  
  presas: Presa[] = [];
  presasActivas: Presa[] = [];
  platosMenu: PlatoMenu[] = [];
  platosMenuActivosEntradas: PlatoMenu[] = [];
  platosMenuActivosSegundos: PlatoMenu[] = [];
  platosMenuActivosBebidas: PlatoMenu[] = [];
  
  cargando = false;
  cargandoPlatos = false;
  cargandoConfiguracion = false;
  cargandoPlatosCarta = false;
  cargandoPrecios = false;
  guardandoPrecios = false;
  procesandoConfiguracion = false;
  
  modalPresaVisible = false;
  modalPlatoVisible = false;
  
  presaSeleccionada: Presa | null = null;
  presaForm = { nombre: '', precioAdicional: 0 };

  platoSeleccionado: PlatoMenu | null = null;
  platoForm = { nombre: '', tipoMenu: 'ENTRADA', permiteCambioPresa: false };
  presasSeleccionadasIds: number[] = [];

  platosSeleccionadosIds: number[] = [];
  platosStockMap: { [key: number]: number } = {};
  presasDiaSeleccionadasIds: number[] = [];
  presasStockMap: { [key: number]: number } = {};

  // ── Configuración de precios ──
  configuracionForm: ConfiguracionRequest = {
    precioMenu: 0,
    precioMenuSinEntrada: 0,
    costoDescartable: 0,
    costoDelivery: 0
  };

  // ── Platos a la carta ──
  platosCarta: PlatoCarta[] = [];
  busquedaCarta = '';
  modalPlatoCartaVisible = false;
  platoCartaSeleccionado: PlatoCarta | null = null;
  guardandoPlatoCarta = false;
  platoCartaForm: PlatoCartaRequest = {
    nombre: '',
    precio: 0,
    stock: 0,
    activo: true
  };

  ngOnInit() {
    this.cambiarTab('presas');
  }

  cambiarTab(tab: 'presas' | 'menu' | 'carta' | 'configurar' | 'precios') {
    this.tabActiva = tab;
    if (tab === 'presas' && this.presas.length === 0) this.cargarPresas();
    if (tab === 'menu') {
      this.cargarPlatosMenu();
      this.cargarPresasActivas();
    }
    if (tab === 'carta') {
      this.cargarPlatosCarta();
    }
    if (tab === 'configurar') {
      this.cargandoConfiguracion = true;
      this.cargarConfiguracionMenuDia();
    }
    if (tab === 'precios') {
      this.cargarConfiguracionPrecios();
    }
  }

  cambiarSubTabMenu(tipo: 'ENTRADA' | 'SEGUNDO' | 'BEBIDA') {
    this.subTabMenu = tipo;
  }

  //  Filtra los platos por tipo actual
  platosPorTipo(tipo: string): PlatoMenu[] {
    return this.platosMenu.filter(p => p.tipoMenu === tipo);
  }

  getNombreTipo(tipo: string): string {
    const mapa: { [key: string]: string } = {
      'ENTRADA': 'Entrada',
      'SEGUNDO': 'Segundo',
      'BEBIDA': 'Bebida'
    };
    return mapa[tipo] || 'Plato';
  }

  getNombreTipoPlural(tipo: string): string {
    const mapa: { [key: string]: string } = {
      'ENTRADA': 'entradas',
      'SEGUNDO': 'segundos',
      'BEBIDA': 'bebidas'
    };
    return mapa[tipo] || 'platos';
  }

  // ═══════════════════════════════════════════════════════════
  // LÓGICA DE PLATOS A LA CARTA
  // ═══════════════════════════════════════════════════════════
  get platosCartaFiltrados(): PlatoCarta[] {
    const q = this.busquedaCarta.trim().toLowerCase();
    if (!q) {
      return this.platosCarta;
    }
    return this.platosCarta.filter(plato => plato.nombre.toLowerCase().includes(q));
  }

  cargarPlatosCarta() {
    this.cargandoPlatosCarta = true;
    this.cdr.detectChanges();

    this.platoCartaService.listar().subscribe({
      next: (platos) => {
        this.platosCarta = platos;
        this.cargandoPlatosCarta = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoPlatosCarta = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudieron cargar los platos a la carta')
        });
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalPlatoCarta(plato?: PlatoCarta) {
    this.platoCartaSeleccionado = plato || null;
    this.platoCartaForm = plato
      ? {
          nombre: plato.nombre,
          precio: plato.precio,
          stock: plato.stock,
          activo: plato.activo
        }
      : {
          nombre: '',
          precio: 0,
          stock: 0,
          activo: true
        };
    this.modalPlatoCartaVisible = true;
  }

  guardarPlatoCarta() {
    const nombre = this.platoCartaForm.nombre.trim();
    const precio = Number(this.platoCartaForm.precio);
    const stock = Number(this.platoCartaForm.stock);

    if (!nombre) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'El nombre es obligatorio' });
      return;
    }
    if (!Number.isFinite(precio) || precio <= 0) {
      this.messageService.add({ severity: 'warn', summary: 'Precio inválido', detail: 'El precio debe ser mayor a 0' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      this.messageService.add({ severity: 'warn', summary: 'Stock inválido', detail: 'El stock debe ser un entero mayor o igual a 0' });
      return;
    }

    this.guardandoPlatoCarta = true;
    const payload: PlatoCartaRequest = {
      nombre,
      precio,
      stock,
      activo: this.platoCartaForm.activo
    };

    const accion = this.platoCartaSeleccionado
      ? this.platoCartaService.actualizar(this.platoCartaSeleccionado.id, payload)
      : this.platoCartaService.crear(payload);

    accion.subscribe({
      next: () => {
        this.guardandoPlatoCarta = false;
        this.messageService.add({
          severity: 'success',
          summary: '¡Éxito!',
          detail: this.platoCartaSeleccionado ? 'Plato actualizado' : 'Plato creado'
        });
        this.modalPlatoCartaVisible = false;
        this.cargarPlatosCarta();
      },
      error: (err) => {
        this.guardandoPlatoCarta = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudo guardar el plato')
        });
        this.cdr.detectChanges();
      }
    });
  }

  eliminarPlatoCarta(plato: PlatoCarta) {
    this.confirmationService.confirm({
      message: `¿Eliminar el plato "${plato.nombre}"? Esta acción no se puede deshacer.`,
      header: 'Eliminar plato',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.platoCartaService.eliminar(plato.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Plato eliminado',
              detail: `"${plato.nombre}" fue eliminado correctamente`
            });
            this.cargarPlatosCarta();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: obtenerMensajeError(err, 'No se pudo eliminar el plato')
            });
            this.cdr.detectChanges();
          }
        });
      }
    });
  }

  // ═══════════════════════════════════════════════════════════
  // LÓGICA DE PRESAS
  // ═══════════════════════════════════════════════════════════
  cargarPresas() {
    this.cargando = true;
    this.presaService.listar().subscribe({
      next: (presas) => {
        this.presas = presas;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar las presas') });
        this.cdr.detectChanges();
      }
    });
  }

  cargarPresasActivas() {
    this.presaService.listar().subscribe({
      next: (presas) => {
        this.presasActivas = presas.filter(p => p.activo);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar las presas activas') });
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalPresa(presa?: Presa) {
    this.presaSeleccionada = presa || null;
    this.presaForm = presa ? { nombre: presa.nombre, precioAdicional: presa.precioAdicional } : { nombre: '', precioAdicional: 0 };
    this.modalPresaVisible = true;
  }

  guardarPresa() {
    if (!this.presaForm.nombre.trim()) return;
    const accion = this.presaSeleccionada 
      ? this.presaService.actualizar(this.presaSeleccionada.id, this.presaForm)
      : this.presaService.crear(this.presaForm);

    accion.subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: '¡Éxito!', detail: `Presa ${this.presaSeleccionada ? 'actualizada' : 'creada'}` });
        this.modalPresaVisible = false;
        this.cargarPresas();
        if (this.tabActiva === 'menu' || this.tabActiva === 'configurar') this.cargarPresasActivas();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo guardar') })
    });
  }

  confirmarDeshabilitarPresa(presa: Presa) {
    const accionTexto = presa.activo ? 'deshabilitar' : 'activar';
    this.confirmarCambioEstado(
      presa.activo ? this.presaService.deshabilitar(presa.id) : this.presaService.activar(presa.id),
      accionTexto, presa.nombre, () => this.cargarPresas()
    );
  }

  // ═══════════════════════════════════════════════════════════
  // LÓGICA DE PLATOS DEL MENÚ
  // ═══════════════════════════════════════════════════════════
  cargarPlatosMenu() {
    this.cargandoPlatos = true;
    this.platoMenuService.listar().subscribe({
      next: (platos) => {
        this.platosMenu = platos;
        this.cargandoPlatos = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoPlatos = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar los platos') });
        this.cdr.detectChanges();
      }
    });
  }

  cargarPlatosMenuActivos() {
    this.platoMenuService.listar().subscribe({
      next: (platos) => {
        const activos = platos.filter(p => p.activo);
        this.platosMenuActivosEntradas = activos.filter(p => p.tipoMenu === 'ENTRADA');
        this.platosMenuActivosSegundos = activos.filter(p => p.tipoMenu === 'SEGUNDO');
        this.platosMenuActivosBebidas = activos.filter(p => p.tipoMenu === 'BEBIDA');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudieron cargar los platos activos') });
        this.cdr.detectChanges();
      }
    });
  }

  abrirModalPlato(plato?: PlatoMenu) {
    this.platoSeleccionado = plato || null;
    if (plato) {
      this.platoForm = { nombre: plato.nombre, tipoMenu: plato.tipoMenu, permiteCambioPresa: plato.permiteCambioPresa };
      this.presasSeleccionadasIds = plato.presasAsociadas?.map(p => p.id) || [];
    } else {
      //  NUEVO: El tipo se fija según la sub-pestaña activa
      this.platoForm = { nombre: '', tipoMenu: this.subTabMenu, permiteCambioPresa: false };
      this.presasSeleccionadasIds = [];
    }
    this.modalPlatoVisible = true;
  }

  isPresaSelected(presaId: number): boolean {
    return this.presasSeleccionadasIds.includes(presaId);
  }

  togglePresa(presaId: number) {
    if (this.isPresaSelected(presaId)) {
      this.presasSeleccionadasIds = this.presasSeleccionadasIds.filter(id => id !== presaId);
    } else {
      this.presasSeleccionadasIds.push(presaId);
    }
  }

  guardarPlato() {
    if (!this.platoForm.nombre.trim()) return;
    
    // Si es segundo y permite cambio, debe tener al menos una presa
    if (this.platoForm.tipoMenu === 'SEGUNDO' && this.platoForm.permiteCambioPresa && this.presasSeleccionadasIds.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Debes seleccionar al menos una presa' });
      return;
    }

    // Si NO es segundo, fuerza permiteCambioPresa = false y presas vacías
    const payload = {
      nombre: this.platoForm.nombre,
      tipoMenu: this.platoForm.tipoMenu,
      permiteCambioPresa: this.platoForm.tipoMenu === 'SEGUNDO' ? this.platoForm.permiteCambioPresa : false,
      presaIds: this.platoForm.tipoMenu === 'SEGUNDO' && this.platoForm.permiteCambioPresa ? this.presasSeleccionadasIds : []
    };

    const accion = this.platoSeleccionado
      ? this.platoMenuService.actualizar(this.platoSeleccionado.id, payload)
      : this.platoMenuService.crear(payload);

    accion.subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: '¡Éxito!', detail: `${this.getNombreTipo(this.platoForm.tipoMenu)} ${this.platoSeleccionado ? 'actualizado' : 'creado'}` });
        this.modalPlatoVisible = false;
        this.cargarPlatosMenu();
        if (this.tabActiva === 'configurar') this.cargarPlatosMenuActivos();
      },
      error: (err) => this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo guardar') })
    });
  }

  confirmarDeshabilitarPlato(plato: PlatoMenu) {
    const accionTexto = plato.activo ? 'deshabilitar' : 'activar';
    this.confirmarCambioEstado(
      this.platoMenuService.cambiarEstado(plato.id),
      accionTexto, plato.nombre, () => this.cargarPlatosMenu()
    );
  }

  // ═══════════════════════════════════════════════════════════
  // LÓGICA: CONFIGURAR MENÚ DEL DÍA
  // ═══════════════════════════════════════════════════════════
  /**
   * Carga en paralelo platos, presas y la configuración del día.
   * Se usa al entrar por primera vez a la pestaña para evitar que la
   * vista muestre "No hay ..." mientras las peticiones están en curso.
   */
  cargarConfiguracionMenuDia() {
    this.cargandoConfiguracion = true;
    this.cdr.detectChanges();

    forkJoin({
      platos: this.platoMenuService.listar(),
      presas: this.presaService.listar(),
      config: this.menuDiaService.obtenerConfigurado()
    }).subscribe({
      next: ({ platos, presas, config }) => {
        this.platosMenu = platos;
        this.presas = presas;

        const activos = platos.filter(p => p.activo);
        this.platosMenuActivosEntradas = activos.filter(p => p.tipoMenu === 'ENTRADA');
        this.platosMenuActivosSegundos = activos.filter(p => p.tipoMenu === 'SEGUNDO');
        this.platosMenuActivosBebidas = activos.filter(p => p.tipoMenu === 'BEBIDA');
        this.presasActivas = presas.filter(p => p.activo);

        this.platosSeleccionadosIds = config.platos?.map((p: any) => p.id) || [];
        this.platosStockMap = {};
        config.platos?.forEach((p: any) => { this.platosStockMap[p.id] = p.stock; });

        this.presasDiaSeleccionadasIds = config.presas?.map((p: any) => p.id) || [];
        this.presasStockMap = {};
        config.presas?.forEach((p: any) => { this.presasStockMap[p.id] = p.stock; });

        this.cargandoConfiguracion = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoConfiguracion = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudo cargar la configuración del menú del día')
        });
        this.cdr.detectChanges();
      }
    });
  }

  cargarMenuDiaConfigurado() {
    this.menuDiaService.obtenerConfigurado().subscribe({
      next: (config: any) => {
        this.platosSeleccionadosIds = config.platos?.map((p: any) => p.id) || [];
        this.platosStockMap = {};
        config.platos?.forEach((p: any) => { this.platosStockMap[p.id] = p.stock; });

        this.presasDiaSeleccionadasIds = config.presas?.map((p: any) => p.id) || [];
        this.presasStockMap = {};
        config.presas?.forEach((p: any) => { this.presasStockMap[p.id] = p.stock; });

        this.cdr.detectChanges();
      },
      error: () => {
        this.platosSeleccionadosIds = [];
        this.platosStockMap = {};
        this.presasDiaSeleccionadasIds = [];
        this.presasStockMap = {};
        this.cdr.detectChanges();
      }
    });
  }

  isPlatoSeleccionado(platoId: number): boolean {
    return this.platosSeleccionadosIds.includes(platoId);
  }

  togglePlato(platoId: number) {
    if (this.isPlatoSeleccionado(platoId)) {
      this.platosSeleccionadosIds = this.platosSeleccionadosIds.filter(id => id !== platoId);
      delete this.platosStockMap[platoId];
    } else {
      this.platosSeleccionadosIds.push(platoId);
      this.platosStockMap[platoId] = 20;
    }
  }

  isPresaDiaSeleccionada(presaId: number): boolean {
    return this.presasDiaSeleccionadasIds.includes(presaId);
  }

  togglePresaDia(presaId: number) {
    if (this.isPresaDiaSeleccionada(presaId)) {
      this.presasDiaSeleccionadasIds = this.presasDiaSeleccionadasIds.filter(id => id !== presaId);
      delete this.presasStockMap[presaId];
    } else {
      this.presasDiaSeleccionadasIds.push(presaId);
      this.presasStockMap[presaId] = 30;
    }
  }

  get totalStockPlatos(): number {
    return this.platosSeleccionadosIds.reduce((sum, id) => sum + (this.platosStockMap[id] || 0), 0);
  }

  cargarConfiguracionPrecios() {
    this.cargandoPrecios = true;
    this.cdr.detectChanges();

    this.menuService.getConfiguracion().subscribe({
      next: (config) => {
        this.configuracionForm = {
          precioMenu: config.precioMenu ?? 0,
          precioMenuSinEntrada: config.precioMenuSinEntrada ?? config.precioMenu ?? 0,
          costoDescartable: config.costoDescartable ?? 0,
          costoDelivery: config.costoDelivery ?? 0
        };
        this.cargandoPrecios = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoPrecios = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudo cargar la configuración de precios')
        });
        this.cdr.detectChanges();
      }
    });
  }

  guardarPrecios() {
    const precioMenu = Number(this.configuracionForm.precioMenu);
    const precioMenuSinEntrada = Number(this.configuracionForm.precioMenuSinEntrada);
    const costoDescartable = Number(this.configuracionForm.costoDescartable);
    const costoDelivery = Number(this.configuracionForm.costoDelivery);
    const valores = [precioMenu, precioMenuSinEntrada, costoDescartable, costoDelivery];

    if (valores.some(valor => !Number.isFinite(valor) || valor < 0)) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Datos inválidos',
        detail: 'Todos los precios deben ser números mayores o iguales a 0'
      });
      return;
    }

    this.guardandoPrecios = true;
    const payload: ConfiguracionRequest = {
      precioMenu,
      precioMenuSinEntrada,
      costoDescartable,
      costoDelivery
    };

    this.menuService.actualizarConfiguracion(payload).subscribe({
      next: (config) => {
        this.guardandoPrecios = false;
        this.configuracionForm = {
          precioMenu: config.precioMenu ?? precioMenu,
          precioMenuSinEntrada: config.precioMenuSinEntrada ?? precioMenuSinEntrada,
          costoDescartable: config.costoDescartable ?? costoDescartable,
          costoDelivery: config.costoDelivery ?? costoDelivery
        };
        this.messageService.add({
          severity: 'success',
          summary: 'Precios actualizados',
          detail: 'La configuración se guardó correctamente'
        });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoPrecios = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: obtenerMensajeError(err, 'No se pudieron guardar los precios')
        });
        this.cdr.detectChanges();
      }
    });
  }

  publicarMenuDia() {
    if (this.platosSeleccionadosIds.length === 0 && this.presasDiaSeleccionadasIds.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Debes seleccionar al menos un plato o presa' });
      return;
    }

    this.procesandoConfiguracion = true;

    this.confirmationService.confirm({
      message: `¿Publicar menú para hoy?\n\n• ${this.platosSeleccionadosIds.length} platos\n• ${this.presasDiaSeleccionadasIds.length} presas`,
      header: 'Confirmar Publicación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, publicar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-success',
      accept: () => {
        const request = {
          platos: this.platosSeleccionadosIds.map(id => ({ catalogoPlatoMenuId: id, stock: this.platosStockMap[id] || 0 })),
          presas: this.presasDiaSeleccionadasIds.map(id => ({ presaId: id, stock: this.presasStockMap[id] || 0 }))
        };

        this.menuDiaService.configurar(request).subscribe({
          next: (response: any) => {
            this.messageService.add({ severity: 'success', summary: '¡Menú Publicado!', detail: `${response.totalPlatos} platos y ${response.totalPresas} presas configurados` });
            this.procesandoConfiguracion = false;
            this.cargarMenuDiaConfigurado();
          },
          error: (err) => {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo publicar') });
            this.procesandoConfiguracion = false;
          }
        });
      },
      reject: () => { this.procesandoConfiguracion = false; }
    });
  }

  // ═══════════════════════════════════════════════════════════
  // UTILIDADES
  // ═══════════════════════════════════════════════════════════
  private confirmarCambioEstado(accion: any, accionTexto: string, nombre: string, callback: () => void) {
    this.confirmationService.confirm({
      message: `¿Estás seguro de ${accionTexto} "${nombre}"?`,
      header: accionTexto === 'deshabilitar' ? 'Deshabilitar' : 'Activar',
      icon: accionTexto === 'deshabilitar' ? 'pi pi-exclamation-triangle' : 'pi pi-check',
      acceptLabel: accionTexto === 'deshabilitar' ? 'Sí, deshabilitar' : 'Sí, activar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: accionTexto === 'deshabilitar' ? 'p-button-danger' : 'p-button-success',
      accept: () => {
        accion.subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Éxito', detail: `"${nombre}" ${accionTexto}do correctamente` });
            callback();
          },
          error: (err: any) => this.messageService.add({ severity: 'error', summary: 'Error', detail: obtenerMensajeError(err, 'No se pudo cambiar el estado') })
        });
      }
    });
  }
}