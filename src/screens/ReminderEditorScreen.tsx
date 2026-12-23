import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { View } from 'react-native';

import { IconButton, T, Title } from '../components/primitives';
import { ReminderList } from '../components/reminders/ReminderList';
import { Screen } from '../components/Screen';
import { CarsStackParamList } from '../navigation/types';
import { useStore } from '../state/store';

type Props = NativeStackScreenProps<CarsStackParamList, 'ReminderEditor'>;

export function ReminderEditorScreen({ route, navigation }: Props) {
  const { carId } = route.params;
  const car = useStore((s) => s.cars.find((x) => x.id === carId));
  const toggleReminder = useStore((s) => s.toggleReminder);
  const removeReminder = useStore((s) => s.removeReminder);
  const setChannel = useStore((s) => s.setReminderChannel);
  const addReminder = useStore((s) => s.addReminder);
  const updateReminder = useStore((s) => s.updateReminder);

  if (!car) {
    return (
      <Screen>
        <T>Car not found.</T>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row' }}>
        <IconButton
          icon="back"
          onPress={() => navigation.navigate('CarDetail', { carId })}
          testID="reminders-back"
          accessibilityLabel={`Back to ${car.name}`}
        />
      </View>

      <Title sub={`New cars start with your default reminders (Settings). Changes here only affect ${car.name}.`}>Reminders</Title>

      <ReminderList
        key={carId}
        items={car.reminders}
        idPrefix="reminder"
        schedule={car.schedule}
        nextCleaning={car.nextCleaning}
        onToggle={(id) => toggleReminder(carId, id)}
        onRemove={(id) => removeReminder(carId, id)}
        onChannel={(id, ch) => setChannel(carId, id, ch)}
        onAdd={(p) => addReminder(carId, p)}
        onUpdate={(id, v) => updateReminder(carId, id, v)}
        emptyText="No reminders yet. You won't be alerted for this car."
      />
    </Screen>
  );
}
