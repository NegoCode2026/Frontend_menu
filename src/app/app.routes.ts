import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: 'privacidad', loadComponent: () => import('./features/info.component').then(m => m.InfoComponent) },
  { path: 'aviso', loadComponent: () => import('./features/info.component').then(m => m.InfoComponent) },
  { path: 'terminos', loadComponent: () => import('./features/info.component').then(m => m.InfoComponent) },
  { path: 'planes', loadComponent: () => import('./features/info.component').then(m => m.InfoComponent) },

  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'menu/:slug',
    loadComponent: () => import('./features/public-menu/public-menu.component').then((m) => m.PublicMenuComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  { path: '**', redirectTo: '/admin' },
];