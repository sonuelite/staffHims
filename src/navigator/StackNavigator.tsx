import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';

import type { RootState } from '../store/store';

import LoginScreen from '../screens/auth/signIn/LoginScreen';
import DoctorTabNavigator from './DoctorTabNavigator';
import EmergencyTabNavigator from './EmergencyTabNavigator';
import ConsultScreen from '../screens/doctor/consult/ConsultScreen';
import PhysicianAssessmentScreen from '../screens/doctor/ward/physicianAssesment/PhysicianAssesmentScreen';
import { Patient } from '../screens/doctor/ward/WardScreen';
import Cpoe from '../screens/doctor/ward/cpoe/Cpoe';
import Discharge from '../screens/doctor/ward/discharge/Discharge';
import SignInOt from '../screens/doctor/ward/ot/SignInOt';
import TimeOutOt from '../screens/doctor/ward/ot/TimeOutOt';
import type {OtCase} from '../network/api';

export type RootStackParamList = {
  LoginScreen: undefined;
  DoctorDashboard: undefined;
  Cpoe: {patient: Patient};
  Discharge: {patient: Patient};
  SignInOt: {otCase: OtCase};
  TimeOutOt: {otCase: OtCase};
  PhysicianAssessment: {
  patient: Patient;
};
};
const Stack = createNativeStackNavigator<RootStackParamList>();

const StackNavigator = () => {
  const isLoggedIn = useSelector((state: RootState) => state.auth.isLoggedIn);
  const roleMasterId = useSelector((state: RootState) => state.auth.user?.role_master_id);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          <>
            <Stack.Screen
              name="DoctorDashboard"
              component={roleMasterId === 65 ? EmergencyTabNavigator : DoctorTabNavigator}
            />
            <Stack.Screen name="Cpoe" component={Cpoe} />
            <Stack.Screen name="Discharge" component={Discharge} />
            <Stack.Screen name="SignInOt" component={SignInOt} />
            <Stack.Screen name="TimeOutOt" component={TimeOutOt} />
            {/* <Stack.Screen name="ConsultScreen" component={ConsultScreen} /> */}
                        <Stack.Screen
              name="PhysicianAssessment"
              component={PhysicianAssessmentScreen}
            />
          </>
        ) : (
          <Stack.Screen name="LoginScreen" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default StackNavigator;

