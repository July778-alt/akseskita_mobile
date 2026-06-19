import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Image,
  Alert,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ReportsService } from '../../src/services/reports-service';
import { Category } from '../../src/types';
import { LocationStore } from '../../src/store/location-store';

export default function CreateReportScreen() {
  const router = useRouter();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [imageUri, setImageUri] = useState<string | null>(null);
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  // Fetch categories on mount
  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await ReportsService.getCategories();
        setCategories(data || []);
      } catch (error) {
        console.log('Failed to fetch categories', error);
      }
    }
    loadCategories();
  }, []);

  // Poll for location selection updates when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (LocationStore.selectedLocation) {
        const { latitude, longitude, address } = LocationStore.selectedLocation;
        setLatitude(latitude);
        setLongitude(longitude);
        if (address) setAddress(address);
        
        // Reset the store value to avoid double-processing
        LocationStore.selectedLocation = null;
      }
    }, [])
  );

  const handlePickImage = async () => {
    // Request media library permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'AksesKita needs photo gallery access to upload report photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    // Request camera permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'AksesKita needs camera access to take report photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleCreateReport = async () => {
    if (!title.trim() || !description.trim() || !selectedCategory) {
      Alert.alert('Missing Fields', 'Title, Description, and Category are required.');
      return;
    }

    if (title.length < 5) {
      Alert.alert('Validation Error', 'Title must be at least 5 characters long.');
      return;
    }

    if (description.length < 10) {
      Alert.alert('Validation Error', 'Description must be at least 10 characters long.');
      return;
    }

    setLoading(true);
    try {
      await ReportsService.createReport({
        title: title.trim(),
        description: description.trim(),
        category_id: selectedCategory.id,
        latitude,
        longitude,
        address: address.trim(),
        imageUri: imageUri || undefined,
      });

      Alert.alert(
        'Report Submitted',
        'Thank you! Your report has been successfully created and will be reviewed shortly.',
        [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (error: any) {
      console.log('Report creation failed', error);
      const message = error.response?.data?.message || 'Something went wrong. Please check your network and try again.';
      Alert.alert('Submission Failed', message);
    } finally {
      setLoading(false);
    }
  };

  const renderCategoryItem = ({ item }: { item: Category }) => (
    <TouchableOpacity
      style={styles.categoryItem}
      onPress={() => {
        setSelectedCategory(item);
        setShowCategoryModal(false);
      }}
    >
      <Text style={styles.categoryItemText}>{item.name}</Text>
      {selectedCategory?.id === item.id && (
        <Ionicons name="checkmark-circle" size={20} color="#0c9c8c" />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Form Body */}
        <View style={styles.formContainer}>
          
          {/* Issue Title */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Issue Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Broken pothole on main road"
              placeholderTextColor="#9ca3af"
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Provide clear details about the issue so staff can identify and resolve it..."
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
            />
          </View>

          {/* Category Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category</Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowCategoryModal(true)}
            >
              <Text style={[styles.selectorText, !selectedCategory && styles.placeholderText]}>
                {selectedCategory ? selectedCategory.name : 'Select a category'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Location Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Location Details</Text>
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => router.push('/reports/map-picker')}
            >
              <Ionicons name="map-outline" size={20} color="#0c9c8c" />
              <Text style={styles.locationButtonText}>
                {latitude ? 'Pin Location Updated' : 'Pick Location from Map'}
              </Text>
            </TouchableOpacity>

            {latitude && (
              <View style={styles.locationCoordsCard}>
                <View style={styles.coordsHeader}>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#16a34a" />
                  <Text style={styles.coordsHeaderText}>Coordinates Captured</Text>
                </View>
                <Text style={styles.coordsText}>Lat: {latitude.toFixed(6)}, Lng: {longitude?.toFixed(6)}</Text>
                
                {address && (
                  <View style={styles.coordsAddressRow}>
                    <Ionicons name="location-sharp" size={14} color="#4b5563" />
                    <Text style={styles.coordsAddressText}>{address}</Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Image Picker */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Attach Photo</Text>
            {imageUri ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                <TouchableOpacity
                  style={styles.removeImageBtn}
                  onPress={() => setImageUri(null)}
                >
                  <Ionicons name="close" size={18} color="#ffffff" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoActionsRow}>
                <TouchableOpacity style={styles.photoBtn} onPress={handlePickImage}>
                  <Ionicons name="images-outline" size={24} color="#0c9c8c" />
                  <Text style={styles.photoBtnText}>Gallery</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.photoBtn} onPress={handleTakePhoto}>
                  <Ionicons name="camera-outline" size={24} color="#0c9c8c" />
                  <Text style={styles.photoBtnText}>Take Photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleCreateReport}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name="send" size={16} color="#ffffff" />
                <Text style={styles.submitButtonText}>Submit Report</Text>
              </>
            )}
          </TouchableOpacity>

        </View>
      </ScrollView>

      {/* Category Bottom-Sheet Modal */}
      <Modal
        visible={showCategoryModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={categories}
              renderItem={renderCategoryItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.categoryList}
              ListEmptyComponent={
                <View style={styles.loaderContainer}>
                  <Text style={styles.placeholderText}>Loading categories...</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  formContainer: {
    paddingBottom: 40,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  textArea: {
    height: 120,
    paddingTop: 12,
  },
  selector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#f9fafb',
  },
  selectorText: {
    fontSize: 16,
    color: '#1f2937',
  },
  placeholderText: {
    color: '#9ca3af',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#0c9c8c',
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: '#e6f5f3',
  },
  locationButtonText: {
    color: '#0c9c8c',
    fontSize: 15,
    fontWeight: 'bold',
  },
  locationCoordsCard: {
    marginTop: 10,
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  coordsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  coordsHeaderText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#16a34a',
  },
  coordsText: {
    fontSize: 12,
    color: '#6b7280',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 4,
  },
  coordsAddressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
  },
  coordsAddressText: {
    flex: 1,
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 16,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  photoBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingVertical: 16,
    backgroundColor: '#f9fafb',
    gap: 6,
  },
  photoBtnText: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '600',
  },
  imagePreviewContainer: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  imagePreview: {
    width: '100%',
    height: 180,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: '#0c9c8c',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    shadowColor: '#0c9c8c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '60%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingBottom: 16,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  categoryList: {
    paddingBottom: 20,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  categoryItemText: {
    fontSize: 16,
    color: '#374151',
  },
  loaderContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
