export function cardImageUrl(img: { id: number; fileName: string }): string {
  const tpl = import.meta.env.VITE_CARD_IMAGE_URL_TEMPLATE as string | undefined;
  if (tpl?.trim()) {
    return tpl.replaceAll('{id}', String(img.id)).replaceAll('{fileName}', encodeURIComponent(img.fileName));
  }
  return `/flat-service/files/${img.id}`;
}
