/**
 * MilesInputDirective
 *
 * Convierte un <input> en un campo de dinero con separador de miles visual (puntos).
 * Se integra con Reactive Forms como ControlValueAccessor:
 *   - Almacena el valor como número entero (null si vacío).
 *   - Muestra el número formateado con puntos cada 3 dígitos.
 *   - Nunca envía puntos, espacios ni caracteres extra al backend.
 *
 * Uso en template:
 *   <input matInput milesInput formControlName="valor" inputmode="numeric" />
 */

import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Directive({
  selector:   'input[milesInput]',
  standalone: true,
  host: {
    '(input)': 'onInput($event)',
    '(blur)':  'onBlur()',
  },
  providers: [{
    provide:     NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => MilesInputDirective),
    multi:       true,
  }],
})
export class MilesInputDirective implements ControlValueAccessor {

  private readonly el = inject(ElementRef<HTMLInputElement>);

  // Callbacks registrados por Angular Forms
  private _onChange:  (v: number | null) => void = () => {};
  private _onTouched: () => void = () => {};

  // ── ControlValueAccessor ──────────────────────────────────────────

  /** Recibe el valor del FormControl → lo muestra formateado. */
  writeValue(value: number | null | undefined): void {
    const n = value != null ? Math.round(Number(value)) : null;
    this.el.nativeElement.value = n != null && !isNaN(n) ? formatMiles(n) : '';
  }

  registerOnChange(fn: (v: number | null) => void): void { this._onChange  = fn; }
  registerOnTouched(fn: () => void): void                { this._onTouched = fn; }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  // ── Eventos del host (deben ser públicos) ─────────────────────────

  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;

    const cursorPos = input.selectionStart ?? 0;
    const prevLen   = input.value.length;

    // Extrae solo dígitos y convierte a número entero
    const digits = input.value.replace(/\D/g, '');
    const num    = digits.length ? parseInt(digits, 10) : null;

    // Reemplaza el display con el valor formateado
    const formatted = num != null ? formatMiles(num) : '';
    input.value = formatted;

    // Reajusta el cursor considerando los puntos insertados
    const diff = formatted.length - prevLen;
    input.setSelectionRange(cursorPos + diff, cursorPos + diff);

    // Propaga el número limpio al FormControl
    this._onChange(num);
  }

  onBlur(): void {
    this._onTouched();
  }
}

// ── Helper ────────────────────────────────────────────────────────────────────

function formatMiles(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
