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
import { AppIconComponent } from '../../../../shared/components/app-icon/app-icon';
import { ComprobanteModalComponent } from '../../../../shared/components/comprobante-modal/comprobante-modal';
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
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.css'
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