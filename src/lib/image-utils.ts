const IMAGE_WIDTHS = [
  320,
  480,
  640,
  800,
  1200,
  1600,
  1800,
];

export function getResponsiveImageWidth(
  width: number,
  scale = 1,
  maxWidth = 1800
): number {

  const target = Math.min(
    maxWidth,
    Math.max(320, width * Math.min(scale, 2))
  );

  const selected = IMAGE_WIDTHS.find(
    (size) => size >= target
  );

  return Math.min(
    selected ?? maxWidth,
    maxWidth
  );
}

export function optimizeImageUrl(
  uri: string,
  width: number,
  quality = 80
): string {

  try {
    const url = new URL(uri);

    // Otimiza apenas servidores conhecidos.
    // Preserva URLs externas e assinadas.

    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'images.unsplash.com'
    ) {
      return uri;
    }

    url.searchParams.set(
      'w',
      String(Math.round(width))
    );

    url.searchParams.set(
      'q',
      String(quality)
    );

    url.searchParams.set('auto', 'format');
    url.searchParams.set('fit', 'max');

    return url.toString();

  } catch {
    return uri;
  }
}