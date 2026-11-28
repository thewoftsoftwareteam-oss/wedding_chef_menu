import { useEffect, useState } from 'react';
import { resolvePublicAssetUrl } from '../../utils/assetUrl';

type FallbackImageProps = {
  src: string;
  src960?: string;
  preferHighRes?: boolean;
  fallbackSrc: string;
  baseUrl?: string;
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
  baseUrl = import.meta.env.BASE_URL,
  alt,
  width,
  height,
  sizes,
  loading = 'lazy',
  decoding = 'async',
  className,
}: FallbackImageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedSrc = resolvePublicAssetUrl(src, baseUrl);
  const resolvedSrc960 = src960 ? resolvePublicAssetUrl(src960, baseUrl) : undefined;
  const resolvedFallbackSrc = resolvePublicAssetUrl(fallbackSrc, baseUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc, resolvedSrc960, resolvedFallbackSrc]);

  const effectiveSrc = imgFailed
    ? resolvedFallbackSrc
    : preferHighRes && resolvedSrc960
      ? resolvedSrc960
      : resolvedSrc;
  const effectiveSrcSet =
    imgFailed || !resolvedSrc960 ? undefined : `${resolvedSrc} 480w, ${resolvedSrc960} 960w`;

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
