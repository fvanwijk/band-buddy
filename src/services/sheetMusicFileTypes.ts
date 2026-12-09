export const PDF_MIME_TYPE = 'application/pdf';
export const JPEG_MIME_TYPE = 'image/jpeg';

export const SHEET_MUSIC_ACCEPT = `${PDF_MIME_TYPE},${JPEG_MIME_TYPE}`;

export const isSupportedSheetMusicType = (mimeType: string) =>
  mimeType === PDF_MIME_TYPE || mimeType === JPEG_MIME_TYPE;

export const getSheetMusicExtension = (mimeType: string) =>
  mimeType === JPEG_MIME_TYPE ? 'jpg' : 'pdf';

export const getSheetMusicMimeType = (extension: string) =>
  /^jpe?g$/i.test(extension) ? JPEG_MIME_TYPE : PDF_MIME_TYPE;
