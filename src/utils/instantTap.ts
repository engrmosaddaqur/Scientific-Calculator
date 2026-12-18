import React from 'react';

let suppressClickUntil = 0;

const releasePointer = () => {
  suppressClickUntil = performance.now() + 420;
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerup', releasePointer, true);
    window.removeEventListener('pointercancel', releasePointer, true);
  }
};

/**
 * Returns event props that trigger immediately on pointerdown (zero touch-up /
 * 300ms click synthesis delay) while blocking duplicate follow-up click events
 * (even across page switches or long holds) and keeping keyboard activation intact.
 */
export function instantTapProps(action?: () => void): {
  onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
} {
  if (!action) return {};

  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      suppressClickUntil = Infinity;
      if (typeof window !== 'undefined') {
        window.addEventListener('pointerup', releasePointer, true);
        window.addEventListener('pointercancel', releasePointer, true);
      }
      action();
    },
    onClick: () => {
      if (performance.now() <= suppressClickUntil) {
        suppressClickUntil = 0;
        return;
      }
      action();
    },
  };
}
