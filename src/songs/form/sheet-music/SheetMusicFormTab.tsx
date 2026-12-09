import { IconFileMusic, IconFileTypePdf, IconTrash, IconUpload } from '@tabler/icons-react';
import type { FieldError, UseFormRegisterReturn, UseFormSetValue } from 'react-hook-form';

import { SHEET_MUSIC_ACCEPT } from '../../../services/sheetMusicFileTypes';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { EmptyStateBlock } from '../../../ui/empty-state-block/EmptyStateBlock';
import { SheetMusicViewer } from '../../../ui/sheet-music-viewer/SheetMusicViewer';
import type { SongFormData } from '../SongForm';

type SheetMusicFormTabProps = {
  error?: FieldError;
  register: UseFormRegisterReturn;
  setValue: UseFormSetValue<SongFormData>;
  sheetMusicFiles?: FileList;
  sheetMusicFilename?: string;
};

export function SheetMusicFormTab({
  error,
  register,
  setValue,
  sheetMusicFiles,
  sheetMusicFilename,
}: SheetMusicFormTabProps) {
  const file = sheetMusicFiles?.[0];
  const displayFilename = file?.name || sheetMusicFilename;
  const fileSizeKB = file ? Math.round(file.size / 1024) : null;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    await register.onChange(event);

    const file = event.target.files?.[0];
    if (file) {
      setValue('sheetMusicFilename', file.name);
    }
  };

  const handleClear = () => {
    setValue('sheetMusicFiles', undefined);
    setValue('sheetMusicFilename', undefined);
  };

  if (!displayFilename) {
    return (
      <EmptyStateBlock icon={<IconFileMusic className="h-8 w-8" />}>
        <p className="mb-4">No sheet music added yet</p>
        <input
          {...register}
          accept={SHEET_MUSIC_ACCEPT}
          className="hidden"
          id="sheet-music-upload"
          onChange={handleFileChange}
          type="file"
        />
        <Button
          as="label"
          color="primary"
          htmlFor="sheet-music-upload"
          iconStart={<IconUpload className="h-4 w-4" />}
          variant="outlined"
        >
          Upload PDF or JPG
        </Button>
        {error && <p className="mt-2 text-xs text-red-400">{error.message}</p>}
      </EmptyStateBlock>
    );
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm text-slate-300">{displayFilename}</p>
          {fileSizeKB && <p className="text-xs text-slate-400">{fileSizeKB} kB</p>}
          {error && <p className="mt-1 text-xs text-red-400">{error.message}</p>}
        </div>
        <div className="flex gap-2">
          <input
            {...register}
            accept={SHEET_MUSIC_ACCEPT}
            className="hidden"
            id="sheet-music-replace"
            onChange={handleFileChange}
            type="file"
          />
          <Button
            as="label"
            htmlFor="sheet-music-replace"
            iconStart={<IconFileTypePdf className="h-4 w-4" />}
            variant="outlined"
          >
            Replace file
          </Button>
          <Button
            color="danger"
            isIcon
            onClick={handleClear}
            title="Delete sheet music"
            variant="outlined"
          >
            <IconTrash className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {/* Height is half A4 */}
      {file && (
        <div className="mt-4">
          <SheetMusicViewer className="aspect-[2/1.414]" file={file} />
        </div>
      )}
    </Card>
  );
}
