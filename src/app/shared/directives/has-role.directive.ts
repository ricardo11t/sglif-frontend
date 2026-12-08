import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { PerfilAcesso } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';

@Directive({
  selector: '[appHasRole]',
})
export class HasRoleDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly authService = inject(AuthService);

  readonly appHasRole = input.required<PerfilAcesso | readonly PerfilAcesso[]>();

  private hasView = false;

  constructor() {
    effect(() => {
      const rolesInput = this.appHasRole();
      const allowedRoles = Array.isArray(rolesInput) ? rolesInput : [rolesInput];
      const currentPerfil = this.authService.perfil();
      const isAuthorized = currentPerfil !== null && allowedRoles.includes(currentPerfil);

      if (isAuthorized && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!isAuthorized && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
