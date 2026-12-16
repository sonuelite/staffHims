import React, {useRef, useState} from 'react';
import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useDispatch} from 'react-redux';

import {logout} from '../../../store/authSlice';
import {clearStaffSession} from '../../../utils/authSession';

const SelfServiceScreen = () => {
  const dispatch = useDispatch();
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutInProgress = useRef(false);

  const handleLogout = async () => {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;
    setLoggingOut(true);

    try {
      await clearStaffSession();
      dispatch(logout());
    } catch {
      logoutInProgress.current = false;
      setLoggingOut(false);
      Alert.alert('Logout failed', 'Unable to clear your session. Please try again.');
    }
  };

  const confirmLogout = () => {
    if (logoutInProgress.current) return;
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Logout', style: 'destructive', onPress: handleLogout},
    ]);
  };

  return (
    <View style={styles.container}>
      <Text>SelfServiceScreen</Text>
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={confirmLogout}
        disabled={loggingOut}
        accessibilityRole="button"
        accessibilityState={{disabled: loggingOut}}>
        <Text style={styles.logoutText}>{loggingOut ? 'Logging out...' : 'Logout'}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default SelfServiceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButton: {
    backgroundColor: '#D32F2F',
    padding: 14,
    borderRadius: 10,
    marginTop: 30,
    alignItems: 'center',
  },
  logoutText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
