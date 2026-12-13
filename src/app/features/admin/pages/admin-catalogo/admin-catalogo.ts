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
import { AppIconComponent } from '../../../../shared/components/app-icon/app-icon';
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
  templateUrl: './admin-catalogo.html',
  styleUrl: './admin-catalogo.css'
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
  busquedaPresa = '';
  busquedaPlatoMenu = '';
  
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

  get presasFiltradas(): Presa[] {
    const q = this.busquedaPresa.trim().toLowerCase();
    if (!q) {
      return this.presas;
    }
    return this.presas.filter(presa => presa.nombre.toLowerCase().includes(q));
  }

  platosMenuFiltrados(): PlatoMenu[] {
    const tipo = this.subTabMenu;
    const q = this.busquedaPlatoMenu.trim().toLowerCase();
    return this.platosMenu.filter(plato =>
      plato.tipoMenu === tipo && (!q || plato.nombre.toLowerCase().includes(q))
    );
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

  getEtiquetaNuevo(tipo: string): string {
    const mapa: { [key: string]: string } = {
      'ENTRADA': 'Nueva entrada',
      'SEGUNDO': 'Nuevo segundo',
      'BEBIDA': 'Nueva bebida'
    };
    return mapa[tipo] || 'Nuevo plato';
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

  eliminarPresa(presa: Presa) {
    this.confirmationService.confirm({
      message: `¿Eliminar la presa "${presa.nombre}"? Esta acción no se puede deshacer.`,
      header: 'Eliminar presa',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.presaService.eliminar(presa.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Presa eliminada',
              detail: `"${presa.nombre}" fue eliminada correctamente`
            });
            this.cargarPresas();
            if (this.tabActiva === 'menu' || this.tabActiva === 'configurar') this.cargarPresasActivas();
          },
          error: (err) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: obtenerMensajeError(err, 'No se pudo eliminar la presa')
            });
            this.cdr.detectChanges();
          }
        });
      }
    });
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

  eliminarPlatoMenu(plato: PlatoMenu) {
    this.confirmationService.confirm({
      message: `¿Eliminar el plato "${plato.nombre}"? Esta acción no se puede deshacer.`,
      header: 'Eliminar plato del menú',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.platoMenuService.eliminar(plato.id).subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Plato eliminado',
              detail: `"${plato.nombre}" fue eliminado correctamente`
            });
            this.cargarPlatosMenu();
            if (this.tabActiva === 'configurar') this.cargarPlatosMenuActivos();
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