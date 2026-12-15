import React, {useEffect} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {Provider, useDispatch, useSelector} from 'react-redux';

import {store} from './src/store/store';
import type {RootState} from './src/store/store';
import {setAuthLoading, setLogin} from './src/store/authSlice';
import StackNavigator from './src/navigator/StackNavigator';
import {getStaffSession} from './src/utils/authSession';

const AppContent = () => {
  const dispatch = useDispatch();
  const authLoading = useSelector((state: RootState) => state.auth.authLoading);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const session = await getStaffSession();
        if (session) {
          dispatch(setLogin(session));
        }
      } catch {
        // Continue to the login screen if the saved session cannot be read.
      } finally {
        dispatch(setAuthLoading(false));
      }
    };

    restoreSession();
  }, [dispatch]);

  if (authLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator />
      </View>
    );
  }

  return <StackNavigator />;
};

const App = () => {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
};

export default App;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
