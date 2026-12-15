import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  Users,
  Stethoscope,
  Ambulance,
  UserRound,
  BedDouble,
} from 'lucide-react-native';
import QueueScreen from '../screens/doctor/queue/QueueScreen';
import ConsultScreen from '../screens/doctor/consult/ConsultScreen';
import EmergencyPatientScreen from '../screens/doctor/emergency/EmergencyPatientScreen';
import BundleScreen from '../screens/doctor/emergency/BundleScreen';
import type {EmergencyReferral} from '../network/api';
import SelfServiceScreen from '../screens/doctor/selfService/SelfServiceScreen';
import WardsScreen from '../screens/doctor/ward/WardScreen';

export type DoctorTabParamList = {
  Queue: undefined;
  Consult: undefined;
  Wards: undefined;
  Emergency: undefined;
  SelfService: undefined;
};

const Tab = createBottomTabNavigator<DoctorTabParamList>();
export type EmergencyStackParamList = {
  EmergencyPatients: undefined;
  Bundle: {referral: EmergencyReferral};
};
const EmergencyStack = createNativeStackNavigator<EmergencyStackParamList>();

export function EmergencyNavigator() {
  return (
    <EmergencyStack.Navigator screenOptions={{headerShown: false}}>
      <EmergencyStack.Screen name="EmergencyPatients" component={EmergencyPatientScreen} />
      <EmergencyStack.Screen name="Bundle" component={BundleScreen} />
    </EmergencyStack.Navigator>
  );
}

export default function DoctorTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Queue"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1769AA',
        tabBarInactiveTintColor: '#8A94A6',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          //   height: 65,
          //   paddingTop: 7,
          //   paddingBottom: 8,
          //   backgroundColor: '#FFFFFF',
          //   borderTopColor: '#E5E7EB',
        },
      }}
    >
      <Tab.Screen
        name="Queue"
        component={QueueScreen}
        options={{
          tabBarLabel: 'Queue',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />

      <Tab.Screen
        name="Consult"
        component={ConsultScreen}
        options={{
          tabBarLabel: 'Consult',
          tabBarIcon: ({ color, size }) => (
            <Stethoscope color={color} size={size} />
          ),
        }}
      />

      <Tab.Screen
        name="Wards"
        component={WardsScreen}
        options={{
          tabBarLabel: 'Wards',
          tabBarIcon: ({ color, size }) => (
            <BedDouble color={color} size={size} />
          ),
        }}
      />
      
      <Tab.Screen
        name="Emergency"
        component={EmergencyNavigator}
        options={{
          tabBarLabel: 'Emergency',
          tabBarIcon: ({ color, size }) => (
            <Ambulance color={color} size={size} />
          ),
        }}
      />

      <Tab.Screen
        name="SelfService"
        component={SelfServiceScreen}
        options={{
          tabBarLabel: 'Self Service',
          tabBarIcon: ({ color, size }) => (
            <UserRound color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
