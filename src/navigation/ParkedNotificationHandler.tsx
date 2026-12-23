import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';

import { usePendingSpots, useShareCarsWithShortcuts } from '../services/autoPark';
import { carIdFromNotification } from '../services/pendingSpots';
import { RootTabParamList } from './types';

/**
 * Tapping "Subaru parked?" opens the Park screen on the detected spot. Mounted
 * inside a tab screen so navigation is ready. Does nothing until the car list
 * has loaded, or if the spot was already saved or dismissed.
 */
export function ParkedNotificationHandler() {
  useShareCarsWithShortcuts();
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const response = Notifications.useLastNotificationResponse();
  const pending = usePendingSpots();
  const handled = useRef<typeof response>(undefined);

  useEffect(() => {
    if (!response || handled.current === response) return;
    const carId = carIdFromNotification(response.notification.request.identifier);
    const spot = carId ? pending.find((p) => p.carId === carId) : undefined;
    if (!spot) return;
    handled.current = response;
    navigation.navigate('Park', { carId: spot.carId, detected: spot });
  }, [response, pending, navigation]);

  return null;
}
