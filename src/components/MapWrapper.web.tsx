import React from 'react';
import { View, Text } from 'react-native';

export const MapView = ({ children, style }: any) => (
  <View style={[{ backgroundColor: '#e5e7eb', justifyContent: 'center', alignItems: 'center' }, style]}>
    <Text style={{ color: '#6b7280', textAlign: 'center', padding: 20 }}>
      Interactive maps are not supported on the Web browser preview.
      Please open the app in an iOS or Android emulator to view the map.
    </Text>
    <View style={{ display: 'none' }}>
      {children}
    </View>
  </View>
);

export const Marker = () => null;
