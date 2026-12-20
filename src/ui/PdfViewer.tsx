import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { cn } from '../utils/cn';

// Set up worker from local package
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

type PdfViewerProps = {
  file: File | Blob | string | null;
  className?: string;
  zoom?: number;
};

export function PdfViewer({ file, className, zoom = 1 }: PdfViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageWidth, setPageWidth] = useState<number>();
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
  };

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setPageWidth(containerRef.current.clientWidth || undefined);
      }
    };

    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!file) return null;

  return (
    <div ref={containerRef} className={cn('flex overflow-auto', className)}>
      <Document
        className="mx-auto shrink-0"
        file={file}
        onLoadSuccess={handleDocumentLoadSuccess}
        onLoadError={(error) => console.error('PDF load error:', error)}
      >
        {Array.from({ length: numPages }, (_, i) => (
          <div key={i + 1} className="py-2">
            {/* Fit to container width so oversized pages (non-A4/Letter MediaBox) don't exceed canvas limits */}
            <Page
              pageNumber={i + 1}
              renderTextLayer={false}
              width={pageWidth && pageWidth * zoom}
            />
          </div>
        ))}
      </Document>
    </div>
  );
}
