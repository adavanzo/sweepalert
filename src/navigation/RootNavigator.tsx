import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/icons';
import { T } from '../components/primitives';
import { AlertsScreen } from '../screens/AlertsScreen';
import { CarDetailScreen } from '../screens/CarDetailScreen';
import { LookupScreen } from '../screens/LookupScreen';
import { ManageCarsScreen } from '../screens/ManageCarsScreen';
import { MyCarsScreen } from '../screens/MyCarsScreen';
import { ParkScreen } from '../screens/ParkScreen';
import { ReminderEditorScreen } from '../screens/ReminderEditorScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useTheme } from '../theme/ThemeContext';
import { ParkedNotificationHandler } from './ParkedNotificationHandler';
import { CarsStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const CarsStack = createNativeStackNavigator<CarsStackParamList>();

function CarsNavigator() {
  return (
    <>
      <ParkedNotificationHandler />
      <CarsStack.Navigator screenOptions={{ headerShown: false }}>
        <CarsStack.Screen name="MyCars" component={MyCarsScreen} />
        <CarsStack.Screen name="CarDetail" component={CarDetailScreen} />
        <CarsStack.Screen name="ReminderEditor" component={ReminderEditorScreen} />
        <CarsStack.Screen name="ManageCars" component={ManageCarsScreen} />
      </CarsStack.Navigator>
    </>
  );
}

/** Icon + label tab bar. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flexDirection: 'row',
        paddingHorizontal: 8,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom - 6, 8),
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderTopColor: c.line,
      }}
    >
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const color = focused ? c.accent : c.dim;
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            accessibilityRole="tab"
            accessibilityLabel={route.name}
            accessibilityState={{ selected: focused }}
            style={{ flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 3 }}
          >
            <Icon name={route.name as keyof RootTabParamList} color={color} size={25} strokeWidth={focused ? 2.1 : 1.7} />
            <T style={{ fontSize: 12, fontWeight: focused ? '600' : '500', color }}>{route.name}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RootNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tab.Screen name="Cars" component={CarsNavigator} />
      <Tab.Screen name="Park" component={ParkScreen} />
      <Tab.Screen name="Lookup" component={LookupScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
