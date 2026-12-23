import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { AccountComponent } from './pages/account/account.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { ContentViewerComponent } from './pages/content-viewer/content-viewer.component';
import { HomeComponent } from './pages/home/home.component';
import { LibraryComponent } from './pages/library/library.component';
import { LoginComponent } from './pages/login/login.component';
import { PaymentReturnComponent } from './pages/payment-return/payment-return.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'acesso', component: LoginComponent },
  { path: 'biblioteca', component: LibraryComponent, canActivate: [authGuard] },
  { path: 'conteudo/:id', component: ContentViewerComponent, canActivate: [authGuard] },
  { path: 'checkout', component: CheckoutComponent, canActivate: [authGuard] },
  { path: 'pagamento/retorno', component: PaymentReturnComponent, canActivate: [authGuard] },
  { path: 'conta', component: AccountComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];
