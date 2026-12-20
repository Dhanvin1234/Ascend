/**
 * Haptic tick. Android/Chrome: navigator.vibrate. iOS 18+ Safari has no Vibration API, but
 * toggling an <input type="checkbox" switch> via its <label> plays the system haptic.
 */
let label: HTMLLabelElement | null = null;

function iosTick() {
  if (!label) {
    label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-100px;top:-100px;width:1px;height:1px;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
  }
  label.click();
}

let enabled = true;
export function setHapticsEnabled(v: boolean) { enabled = v; }

export function haptic(pattern: number | number[] = 10) {
  if (!enabled) return;
  try {
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      if (navigator.vibrate(pattern)) return;
    }
    iosTick();
    if (Array.isArray(pattern) && pattern.length > 2) setTimeout(iosTick, 180);
  } catch {
    /* ignore */
  }
}
