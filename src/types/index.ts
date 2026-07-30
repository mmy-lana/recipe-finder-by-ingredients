export type ComponentSize = 'sm' | 'md' | 'lg';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export type ThemeTone = 'amber' | 'wood' | 'cream' | 'stone';