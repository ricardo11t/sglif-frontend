import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  variant: ToastVariant;
  title?: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly _toasts = signal<ToastMessage[]>([]);

  readonly toasts = this._toasts.asReadonly();

  success(message: string, title = 'Sucesso', durationMs = 4500): void {
    this.show('success', message, title, durationMs);
  }

  error(message: string, title = 'Erro', durationMs = 6500): void {
    this.show('error', message, title, durationMs);
  }

  warning(message: string, title = 'Atenção', durationMs = 5500): void {
    this.show('warning', message, title, durationMs);
  }

  info(message: string, title = 'Informação', durationMs = 4500): void {
    this.show('info', message, title, durationMs);
  }

  dismiss(id: number): void {
    this._toasts.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    this._toasts.set([]);
  }

  private show(variant: ToastVariant, message: string, title: string, durationMs: number): void {
    const id = this.nextId++;
    this._toasts.update((items) => [...items, { id, variant, title, message }]);

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }
}
