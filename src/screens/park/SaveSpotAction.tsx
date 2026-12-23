import React from 'react';

import { Button } from '../../components/Button';
import { T } from '../../components/primitives';
import { useTheme } from '../../theme/ThemeContext';

type Props = {
  unsupported: boolean;
  saved: boolean;
  /** Enabled reminders on the assigned car, for the confirmation line. */
  activeReminders: number;
  onSave: () => void;
};

/** The save button and the post-save confirmation line. */
export function SaveSpotAction({ unsupported, saved, activeReminders, onSave }: Props) {
  const { c } = useTheme();
  return (
    <>
      <Button title={unsupported ? 'Save location anyway' : 'Save spot'} onPress={onSave} />
      {saved && (
        <T style={{ textAlign: 'center', fontSize: 14.5, fontWeight: '500', color: unsupported ? c.warn : c.ok }}>
          {unsupported
            ? 'Location saved. There are no reminders, because this area has no cleaning schedule.'
            : `Saved, with ${activeReminders} reminder${activeReminders === 1 ? '' : 's'} on.`}
        </T>
      )}
    </>
  );
}
