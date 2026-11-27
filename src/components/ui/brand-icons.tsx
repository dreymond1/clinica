/** Ícones de marca em estilo "linha", consistentes com lucide-react (que não inclui logos). */
type P = React.SVGProps<SVGSVGElement> & { size?: number };

export function WhatsAppIcon({ size = 20, ...props }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.6z" />
      <path d="M9 8.6c0 3.4 2.9 6.4 6.4 6.4l1.1-1.4-1.9-1-1 .9a4.4 4.4 0 0 1-2.9-2.9l.9-1-1-1.9z" />
    </svg>
  );
}

export function InstagramIcon({ size = 20, ...props }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function ToothIcon({ size = 20, ...props }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M7.5 3C5 3 3.5 5 3.5 7.5c0 2 .8 3.3 1.4 4.6.7 1.6.9 3.4 1.2 5.4.3 1.9.9 3.5 2 3.5 1.6 0 1.6-3.2 2-5 .3-1.3.9-2 1.9-2s1.6.7 1.9 2c.4 1.8.4 5 2 5 1.1 0 1.7-1.6 2-3.5.3-2 .5-3.8 1.2-5.4.6-1.3 1.4-2.6 1.4-4.6C20.5 5 19 3 16.5 3c-1.9 0-2.8 1-4.5 1S9.4 3 7.5 3z" />
    </svg>
  );
}
