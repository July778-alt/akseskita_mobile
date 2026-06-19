import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LocationStore } from '../../src/store/location-store';

import { MapView, Marker } from '../../src/components/MapWrapper';

export default function MapPickerScreen() {
  const router = useRouter();
  
  // Default coordinates (Jakarta, Indonesia)
  const [region, setRegion] = useState({
    latitude: -6.200000,
    longitude: 106.816666,
    latitudeDelta: 0.015,
    longitudeDelta: 0.0121,
  });

  const [markerCoordinate, setMarkerCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [address, setAddress] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(false);

  // Initialize marker at center
  useEffect(() => {
    setMarkerCoordinate({
      latitude: region.latitude,
      longitude: region.longitude,
    });
    reverseGeocode(region.latitude, region.longitude);
  }, []);

  const reverseGeocode = async (lat: number, lng: number) => {
    setLoadingAddress(true);
    try {
      // Free OpenStreetMap reverse geocoding API
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress(`Coordinate: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (error) {
      console.log('Error reverse geocoding', error);
      setAddress(`Coordinate: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } finally {
      setLoadingAddress(false);
    }
  };

  const handleMapPress = (e: any) => {
    const coord = e.nativeEvent.coordinate;
    setMarkerCoordinate(coord);
    reverseGeocode(coord.latitude, coord.longitude);
  };

  const handleMarkerDragEnd = (e: any) => {
    const coord = e.nativeEvent.coordinate;
    setMarkerCoordinate(coord);
    reverseGeocode(coord.latitude, coord.longitude);
  };

  const handleSave = () => {
    if (!markerCoordinate) {
      Alert.alert('Error', 'Please select a location on the map first.');
      return;
    }

    LocationStore.selectedLocation = {
      latitude: markerCoordinate.latitude,
      longitude: markerCoordinate.longitude,
      address: address || `Coordinate: ${markerCoordinate.latitude.toFixed(6)}, ${markerCoordinate.longitude.toFixed(6)}`,
    };

    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={region}
        onPress={handleMapPress}
      >
        {markerCoordinate && (
          <Marker
            coordinate={markerCoordinate}
            draggable
            onDragEnd={handleMarkerDragEnd}
            title="Picked Location"
            description="Drag me to refine"
            pinColor="#0c9c8c"
          />
        )}
      </MapView>

      {/* Detail Overlay */}
      <View style={styles.detailsOverlay}>
        <Text style={styles.overlayHeader}>Selected Location</Text>
        
        {loadingAddress ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="small" color="#0c9c8c" />
            <Text style={styles.loaderText}>Fetching address details...</Text>
          </View>
        ) : (
          <View style={styles.addressContainer}>
            <Ionicons name="location" size={20} color="#0c9c8c" />
            <Text style={styles.addressText} numberOfLines={2}>
              {address || 'Tap anywhere on map to pick location.'}
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Confirm Selected Location</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  map: {
    flex: 1,
  },
  detailsOverlay: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  overlayHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  addressText: {
    flex: 1,
    fontSize: 15,
    color: '#1f2937',
    fontWeight: '500',
    lineHeight: 20,
  },
  loaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
  },
  loaderText: {
    fontSize: 14,
    color: '#6b7280',
  },
  saveButton: {
    backgroundColor: '#0c9c8c',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
