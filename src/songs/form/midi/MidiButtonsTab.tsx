import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useMidiEventLogContext } from '../../../contexts/MidiEventLogContext';
import { useMidiDevices } from '../../../midi/useMidiDevices';
import { Grid } from '../../../settings/Grid';
import type { Instrument, MidiEvent } from '../../../types';
import { Alert } from '../../../ui/Alert';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Checkbox } from '../../../ui/Checkbox';
import { SectionHeader } from '../../../ui/section-header/SectionHeader';
import { MidiButtonCard } from './MidiButtonCard';
import { MidiButtonDialog } from './MidiButtonDialog';

type MidiButtonsTabProps = {
  instruments: Instrument[];
  midiEvents?: MidiEvent[];
  onAddEvent?: (event: Omit<MidiEvent, 'id'>) => void;
  onDeleteEvent?: (eventId: string) => void;
  onEditEvent?: (eventId: string, event: Omit<MidiEvent, 'id'>) => void;
  onMoveEvent?: (eventId: string, direction: 'up' | 'down') => void;
};

export function MidiButtonsTab({
  instruments,
  midiEvents,
  onAddEvent,
  onDeleteEvent,
  onEditEvent,
  onMoveEvent,
}: MidiButtonsTabProps) {
  const hasMidiEvents = (midiEvents?.length ?? 0) > 0;
  const [editingEvent, setEditingEvent] = useState<MidiEvent | undefined>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { isReady, outputs } = useMidiDevices();
  const { isOpen: isMidiEventLogOpen, setIsOpen: setIsMidiEventLogOpen } = useMidiEventLogContext();

  const handleDialogClose = () => {
    setEditingEvent(undefined);
    setIsDialogOpen(false);
  };

  const handleDialogSubmit = (event: Omit<MidiEvent, 'id'>) => {
    if (editingEvent) {
      onEditEvent?.(editingEvent.id, event);
    } else {
      onAddEvent?.(event);
    }

    handleDialogClose();
  };

  const handleOpenAddDialog = () => {
    setEditingEvent(undefined);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (event: MidiEvent) => {
    setEditingEvent(event);
    setIsDialogOpen(true);
  };

  const outputsById = new Map(outputs.map((output) => [output.id, output]));
  return (
    <Card>
      {instruments.length === 0 && (
        <Alert severity="info">
          <p>
            Configure MIDI instruments in{' '}
            <Link className="underline hover:text-sky-300" to="/settings/instruments">
              Settings → Instruments
            </Link>{' '}
            to create MIDI buttons.
          </p>
        </Alert>
      )}

      <MidiButtonDialog
        initialData={
          editingEvent
            ? {
                events: editingEvent.events,
                label: editingEvent.label,
                triggerOnSongChange: editingEvent.triggerOnSongChange,
              }
            : undefined
        }
        instruments={instruments}
        isOpen={isDialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
      />

      {/* Buttons List */}
      <div>
        <div className="mb-3">
          <SectionHeader
            actions={
              <Button
                color="primary"
                isIcon
                onClick={handleOpenAddDialog}
                title="Add MIDI button"
                type="button"
                variant="outlined"
              >
                <IconPlus className="h-4 w-4" />
              </Button>
            }
            help="Create buttons that send MIDI messages to your instruments. During a performance, click these buttons to instantly switch sounds and trigger instrument parameters on your connected MIDI devices."
            title="MIDI buttons"
          />
        </div>
        {!hasMidiEvents ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-4 text-center text-sm text-slate-400">
            No MIDI buttons yet.{' '}
            <button className="link" onClick={handleOpenAddDialog} type="button">
              Create one
            </button>
            .
          </div>
        ) : (
          <Grid>
            {midiEvents?.map((event, index) => {
              const isAvailable =
                isReady &&
                event.events.every((action) => {
                  const instrument = instruments.find((inst) => inst.id === action.instrumentId);
                  return !!instrument?.midiInId && outputsById.has(instrument.midiInId);
                });
              return (
                <MidiButtonCard
                  canMoveDown={index < midiEvents.length - 1}
                  canMoveUp={index > 0}
                  key={event.id}
                  event={event}
                  instruments={instruments}
                  isAvailable={isAvailable}
                  onDelete={() => onDeleteEvent?.(event.id)}
                  onEdit={handleOpenEditDialog}
                  onMove={(direction) => onMoveEvent?.(event.id, direction)}
                />
              );
            })}
          </Grid>
        )}

        <div className="mt-4 border-t border-slate-700 pt-4">
          <Checkbox
            checked={isMidiEventLogOpen}
            label="Show MIDI event log"
            onChange={(event) => setIsMidiEventLogOpen(event.target.checked)}
          />
        </div>
      </div>
    </Card>
  );
}
