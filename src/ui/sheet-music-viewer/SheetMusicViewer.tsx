import type { FC } from 'react';

import { JPEG_MIME_TYPE } from '../../services/sheetMusicFileTypes';
import { ImageViewer } from '../ImageViewer';
import { PdfViewer } from '../PdfViewer';

type SheetMusicViewerProps = {
  className?: string;
  file: File;
  zoom?: number;
};

export const SheetMusicViewer: FC<SheetMusicViewerProps> = ({ className, file, zoom }) =>
  file.type === JPEG_MIME_TYPE ? (
    <ImageViewer className={className} file={file} zoom={zoom} />
  ) : (
    <PdfViewer className={className} file={file} zoom={zoom} />
  );
