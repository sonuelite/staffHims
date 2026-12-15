import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

const AmbulanceScreen = () => {
  return (
    <View style={styles.container}>
      <Text>Ambulance</Text>
    </View>
  );
};

export default AmbulanceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
