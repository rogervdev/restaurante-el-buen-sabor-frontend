import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { obtenerMensajeError } from '../../../../core/utils/error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  cargando = false;
  error = '';
  mostrarPassword = false;
  readonly anio = new Date().getFullYear();

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigateByUrl(this.authService.homeUrl());
    }
  }

  ingresar(): void {
    if (!this.email || !this.password || this.cargando) {
      return;
    }

    this.cargando = true;
    this.error = '';

    this.authService.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        this.cargando = false;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destino = returnUrl && returnUrl !== '/login' ? returnUrl : this.authService.homeUrl();
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.cargando = false;
        this.error = obtenerMensajeError(err, 'No se pudo iniciar sesión. Verifica tus credenciales.');
        this.cdr.detectChanges();
      }
    });
  }
}
