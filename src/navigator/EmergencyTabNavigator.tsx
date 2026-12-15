import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Ambulance, HeartPulse, UserRound} from 'lucide-react-native';

import {EmergencyNavigator} from './DoctorTabNavigator';
import AmbulanceScreen from '../screens/doctor/emergency/AmbulanceScreen';
import SelfServiceScreen from '../screens/doctor/selfService/SelfServiceScreen';

type EmergencyTabParamList = {
  Emergency: undefined;
  Ambulance: undefined;
  SelfService: undefined;
};

const Tab = createBottomTabNavigator<EmergencyTabParamList>();

const EmergencyTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Emergency"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1769AA',
        tabBarInactiveTintColor: '#8A94A6',
        tabBarLabelStyle: {fontSize: 11, fontWeight: '600'},
      }}>
      <Tab.Screen
        name="Emergency"
        component={EmergencyNavigator}
        options={{
          tabBarLabel: 'Emergency',
          tabBarIcon: ({color, size}) => <HeartPulse color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Ambulance"
        component={AmbulanceScreen}
        options={{
          tabBarLabel: 'Ambulance',
          tabBarIcon: ({color, size}) => <Ambulance color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="SelfService"
        component={SelfServiceScreen}
        options={{
          tabBarLabel: 'Self Service',
          tabBarIcon: ({color, size}) => <UserRound color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

export default EmergencyTabNavigator;
