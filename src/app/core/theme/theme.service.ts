import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type AppTheme = 'dark' | 'light';

const STORAGE_KEY = 'sglif.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  private readonly themeSignal = signal<AppTheme>(this.readInitialTheme());

  readonly theme = this.themeSignal.asReadonly();
  readonly isDark = computed(() => this.themeSignal() === 'dark');

  constructor() {
    this.applyToDom(this.themeSignal());
    effect(() => {
      const current = this.themeSignal();
      this.applyToDom(current);
      try {
        localStorage.setItem(STORAGE_KEY, current);
      } catch {
        // Ignora indisponibilidade de storage em ambientes restritos
      }
    });
  }

  toggle(): void {
    this.themeSignal.update((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  setTheme(theme: AppTheme): void {
    this.themeSignal.set(theme);
  }

  private readInitialTheme(): AppTheme {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Fallback para tema padrão Supabase Dark
    }
    return 'dark';
  }

  private applyToDom(theme: AppTheme): void {
    const root = this.document?.documentElement;
    if (!root) {
      return;
    }
    root.classList.toggle('dark', theme === 'dark');
  }
}
