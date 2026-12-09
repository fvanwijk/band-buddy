import type { FC } from 'react';

import { JPEG_MIME_TYPE } from '../../services/sheetMusicFileTypes';
import { ImageViewer } from '../ImageViewer';
import { PdfViewer } from '../PdfViewer';

type SheetMusicViewerProps = {
  className?: string;
  file: File;
};

export const SheetMusicViewer: FC<SheetMusicViewerProps> = ({ className, file }) =>
  file.type === JPEG_MIME_TYPE ? (
    <ImageViewer className={className} file={file} />
  ) : (
    <PdfViewer className={className} file={file} />
  );
