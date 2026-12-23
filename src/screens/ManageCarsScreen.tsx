import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Button } from '../components/Button';
import { Card, IconButton, Num, T, Title } from '../components/primitives';
import { Screen } from '../components/Screen';
import { CarTop } from '../components/street';
import { CarsStackParamList } from '../navigation/types';
import { MAX_CARS, useStore } from '../state/store';
import { CAR_PAINTS, FONT } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<CarsStackParamList, 'ManageCars'>;

/** Spoken names for CAR_PAINTS, in the same order. */
const PAINT_NAMES = ['Blue', 'Brown', 'Green', 'Plum', 'Gray'];

export function ManageCarsScreen({ navigation }: Props) {
  const { c } = useTheme();
  const cars = useStore((s) => s.cars);
  const addCar = useStore((s) => s.addCar);
  const loadError = useStore((s) => s.loadError);

  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [paint, setPaint] = useState(0);

  const atLimit = cars.length >= MAX_CARS;

  const onAdd = async () => {
    // addCar returns null at MAX_CARS or on loadError (the form is hidden then anyway).
    if (!(await addCar({ name, plate: plate || undefined, color: CAR_PAINTS[paint] }))) return;
    setName('');
    setPlate('');
    setPaint(0);
    navigation.navigate('MyCars');
  };

  const input = {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: c.card2,
    fontFamily: FONT.regular,
    fontSize: 16,
    color: c.ink,
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row' }}>
        <IconButton icon="back" onPress={() => navigation.navigate('MyCars')} accessibilityLabel="Back to my cars" />
      </View>
      <Title>Manage cars</Title>

      {cars.map((car) => {
        const reminders = car.reminders.filter((r) => r.enabled).length;
        return (
          <Card key={car.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <CarTop color={car.color} width={52} />
            <View style={{ flex: 1, gap: 3 }}>
              <T style={{ fontSize: 17, fontWeight: '600' }}>{car.name}</T>
              <Num style={{ fontSize: 13.5, color: c.dim }}>
                {[car.plate, `${reminders} ${reminders === 1 ? 'reminder' : 'reminders'}`].filter(Boolean).join(' · ')}
              </Num>
            </View>
            <Pressable
              onPress={() => navigation.navigate('CarDetail', { carId: car.id })}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${car.name}`}
              style={{ minHeight: 44, minWidth: 64, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.accentT }}
            >
              <T style={{ fontSize: 14, fontWeight: '600', color: c.accent }}>Edit</T>
            </Pressable>
          </Card>
        );
      })}

      {atLimit || loadError ? (
        // MAX_CARS keeps every car within its share of iOS's 64 pending alerts;
        // while saved state failed to load, addCar refuses (state/store.ts).
        <Card style={{ gap: 6 }}>
          <T style={{ fontSize: 17, fontWeight: '600' }}>New car</T>
          <T style={{ fontSize: 14, color: c.dim }}>
            {loadError
              ? 'Couldn’t load your saved cars yet. Adding cars is paused until they load.'
              : `You’ve reached the ${MAX_CARS}-car limit. Remove a car to add another.`}
          </T>
        </Card>
      ) : (
        <Card style={{ gap: 14 }}>
          <T style={{ fontSize: 17, fontWeight: '600' }}>New car</T>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nickname, like “Alli’s Subaru”"
            placeholderTextColor={c.dim}
            style={input}
          />
          <TextInput
            value={plate}
            onChangeText={setPlate}
            autoCapitalize="characters"
            placeholder="MA plate"
            placeholderTextColor={c.dim}
            style={input}
          />
          <View style={{ gap: 9 }}>
            <T style={{ fontSize: 14, fontWeight: '600', color: c.dim }}>Color</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {CAR_PAINTS.map((hex, i) => (
                <Pressable
                  key={hex}
                  onPress={() => setPaint(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`${PAINT_NAMES[i]} paint`}
                  accessibilityState={{ selected: paint === i }}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: paint === i ? c.accent : 'transparent',
                  }}
                >
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: hex }} />
                </Pressable>
              ))}
            </View>
          </View>
          <Button title="Add car" onPress={onAdd} />
        </Card>
      )}
    </Screen>
  );
}
