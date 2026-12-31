import { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenDoc extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenEl extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

interface FullscreenButtonProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function FullscreenButton({ size = 'md', className = '' }: FullscreenButtonProps) {
  const [supported, setSupported] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setSupported(isFullscreenSupported());
    setIsFullscreen(Boolean(getFullscreenElement()));

    const onChange = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
    };

    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    try {
      const doc = document as FullscreenDoc;
      const el = document.documentElement as FullscreenEl;
      if (getFullscreenElement()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
      }
    } catch {
      // Silently ignore if the browser blocks fullscreen in this context
    }
  };

  const sizeClass =
    size === 'sm' ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-10 h-10';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      className={`${sizeClass} rounded-xl border border-amber-200/35 bg-[#191233]/75 text-amber-100 hover:bg-[#2a1f52]/90 hover:border-amber-200/70 backdrop-blur-sm flex items-center justify-center transition cursor-pointer active:scale-95 ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className={iconClass} />
      ) : (
        <Maximize2 className={iconClass} />
      )}
    </button>
  );
}
