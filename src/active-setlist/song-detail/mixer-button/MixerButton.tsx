import { IconAdjustments } from '@tabler/icons-react';
import { useState } from 'react';
import type { FC } from 'react';

import { Button } from '../../../ui/Button';
import { MixerDialog } from '../mixer-dialog/MixerDialog';

export const MixerButton: FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        color="primary"
        isIcon
        onClick={() => setIsOpen(true)}
        title="Mixer"
        type="button"
        variant="outlined"
      >
        <IconAdjustments className="h-4 w-4" />
      </Button>
      <MixerDialog onClose={() => setIsOpen(false)} open={isOpen} />
    </>
  );
};
