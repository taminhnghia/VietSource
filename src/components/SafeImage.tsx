import { useEffect, useRef, useState } from 'react';
import { Package } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export function SafeImage({ src, alt, className = '', priority = false }: SafeImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reset image status if src prop changes dynamically
  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  // Progressive IntersectionObserver lazy loading with generous 260px preload margin
  useEffect(() => {
    if (priority || inView) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, inView]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 stroke-[1.5] mb-2 text-slate-400" />
        <span className="text-xs font-medium text-slate-500 line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {/* Animated Pearl-Azure Shimmer Skeleton until decoded */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 vs-shimmer"
        />
      )}

      {inView && (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full ${
            className.includes('object-contain') ? 'object-contain' : 'object-cover'
          } transition-all duration-500 ease-out ${
            loaded ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-[1.02] blur-[3px]'
          }`}
        />
      )}
    </div>
  );
}
