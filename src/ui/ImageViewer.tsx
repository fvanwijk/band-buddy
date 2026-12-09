import { useEffect, useState } from 'react';
import type { FC } from 'react';

import { cn } from '../utils/cn';

type ImageViewerProps = {
  alt?: string;
  className?: string;
  file: File | Blob;
};

export const ImageViewer: FC<ImageViewerProps> = ({ alt = 'Sheet music', className, file }) => {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;

  return (
    <div className={cn('flex justify-center overflow-y-auto', className)}>
      <img alt={alt} className="h-auto max-w-full self-start" src={url} />
    </div>
  );
};
