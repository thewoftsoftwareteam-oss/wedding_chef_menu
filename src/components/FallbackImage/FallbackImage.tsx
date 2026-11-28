import { useEffect, useState } from 'react';

type FallbackImageProps = {
  src: string;
  src960?: string;
  preferHighRes?: boolean;
  fallbackSrc: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  className?: string;
};

export function FallbackImage({
  src,
  src960,
  preferHighRes = false,
  fallbackSrc,
  alt,
  width,
  height,
  sizes,
  loading = 'lazy',
  decoding = 'async',
  className,
}: FallbackImageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src, src960]);

  const effectiveSrc = imgFailed ? fallbackSrc : preferHighRes && src960 ? src960 : src;
  const effectiveSrcSet = imgFailed || !src960 ? undefined : `${src} 480w, ${src960} 960w`;

  function handleError() {
    if (!imgFailed) {
      setImgFailed(true);
    }
  }

  return (
    <img
      className={className}
      src={effectiveSrc}
      srcSet={effectiveSrcSet}
      sizes={effectiveSrcSet ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      onError={handleError}
    />
  );
}
