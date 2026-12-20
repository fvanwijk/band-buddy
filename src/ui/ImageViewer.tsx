import { useEffect, useState } from 'react';
import type { FC } from 'react';

import { cn } from '../utils/cn';

type ImageViewerProps = {
  alt?: string;
  className?: string;
  file: File | Blob;
  zoom?: number;
};

export const ImageViewer: FC<ImageViewerProps> = ({
  alt = 'Sheet music',
  className,
  file,
  zoom = 1,
}) => {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;

  return (
    <div className={cn('flex overflow-auto', className)}>
      <img
        alt={alt}
        className="mx-auto h-auto max-w-none shrink-0 self-start"
        src={url}
        style={{ width: `${zoom * 100}%` }}
      />
    </div>
  );
};
