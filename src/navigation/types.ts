import { NavigatorScreenParams } from '@react-navigation/native';

import { PendingSpot } from '../services/pendingSpots';

export type CarsStackParamList = {
  MyCars: undefined;
  CarDetail: { carId: string };
  ReminderEditor: { carId: string };
  ManageCars: undefined;
};

export type RootTabParamList = {
  Cars: NavigatorScreenParams<CarsStackParamList>;
  // `autoLocate` carries a nonce (timestamp) so re-tapping "Park a car here"
  // re-triggers a fresh GPS capture even when the Park tab is already mounted.
  // `detected` puts the pin where the car's Bluetooth disconnected.
  Park: { carId?: string; autoLocate?: number; detected?: PendingSpot } | undefined;
  Lookup: undefined;
  Alerts: undefined;
  Settings: undefined;
};
