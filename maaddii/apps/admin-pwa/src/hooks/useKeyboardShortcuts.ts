import { useEffect } from 'react';

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        const first = document.querySelector<HTMLInputElement>(
          'input[placeholder*="Search"], input[placeholder*="search"]'
        );
        first?.focus();
      }

      if (e.key === '?' && !inInput) {
        e.preventDefault();
        alert(
          'Keyboard shortcuts:\n\n' +
          '  /   Focus search input\n' +
          '  Esc Close modal / blur input\n' +
          '  ?   Show this help'
        );
      }

      if (e.key === 'Escape' && inInput) {
        (target as HTMLInputElement).blur();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}