import React from 'react';
import { View } from 'react-native';

import { Chip, Label } from '../../components/primitives';
import { CarTop } from '../../components/street';
import { Car } from '../../types';

type Props = {
  cars: Car[];
  assignId: string | undefined;
  onAssign: (carId: string) => void;
};

/** "Which car?" row of car chips; one is selected at a time. */
export function CarAssignPicker({ cars, assignId, onAssign }: Props) {
  return (
    <View style={{ gap: 9 }}>
      <Label>Which car?</Label>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {cars.map((car) => (
          <Chip
            key={car.id}
            label={car.name}
            on={assignId === car.id}
            onPress={() => onAssign(car.id)}
            left={<CarTop color={car.color} width={36} />}
          />
        ))}
      </View>
    </View>
  );
}
