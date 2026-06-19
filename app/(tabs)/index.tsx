import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  TextInput,
  Image,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/store/auth-context';
import { ReportsService } from '../../src/services/reports-service';
import { Report } from '../../src/types';
import { API_URL } from '../../src/services/api';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Always show only the logged-in user's reports
  const [filterType, setFilterType] = useState<'my'>('my');

  const fetchReports = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const params: any = {};
      if (filterType === 'my' && user) {
        params.user_id = user.id;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery;
      }

      const response = await ReportsService.getReports(params);
      setReports(response.data || []);
    } catch (error) {
      console.log('Error fetching reports', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterType, searchQuery, user]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchReports(true);
  };

  const getFullImageUrl = (path?: string) => {
    if (!path) return null;
    let cleanPath = path.replace(/\\/g, '/'); // Always fix Windows backslashes
    
    // If backend returned a localhost URL, map it to the active API_URL host (crucial for physical devices)
    if (cleanPath.startsWith('http://localhost') || cleanPath.startsWith('http://127.0.0.1')) {
      const host = API_URL.replace('/api', '');
      cleanPath = cleanPath.replace(/^http:\/\/(localhost|127\.0\.0\.1):\d+/, host);
    }
    
    if (cleanPath.startsWith('http://') || cleanPath.startsWith('https://')) return cleanPath;
    
    const host = API_URL.replace('/api', '');
    return `${host}/${cleanPath.replace(/^\//, '')}`;
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return { bg: '#e6f4ea', text: '#137333' }; // Green
      case 'in_progress':
        return { bg: '#f3e8ff', text: '#6b21a8' }; // Purple
      case 'verified':
        return { bg: '#e8f0fe', text: '#1a73e8' }; // Blue
      case 'rejected':
        return { bg: '#fce8e6', text: '#c5221f' }; // Red
      default:
        return { bg: '#fef3c7', text: '#b45309' }; // Pending - Amber
    }
  };

  const renderStatusText = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderReportItem = ({ item }: { item: Report }) => {
    const statusColor = getStatusBadgeColor(item.status);
    const imageUrl = getFullImageUrl(item.image_url);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/reports/${item.id}`)}
        activeOpacity={0.9}
      >
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.cardImage} />
        ) : (
          <View style={styles.placeholderImageContainer}>
            <Ionicons name="image-outline" size={40} color="#9ca3af" />
          </View>
        )}

        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
              <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
                {renderReportItemStatusText(item.status)}
              </Text>
            </View>
            <Text style={styles.cardDate}>{formatDate(item.created_at)}</Text>
          </View>

          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {item.description}
          </Text>

          <View style={styles.cardFooter}>
            <View style={styles.footerInfo}>
              <Ionicons name="folder-open-outline" size={14} color="#6b7280" />
              <Text style={styles.footerText}>
                {item.category?.name || 'Issue'}
              </Text>
            </View>

            {item.address && (
              <View style={[styles.footerInfo, { flex: 1, marginLeft: 12 }]}>
                <Ionicons name="location-outline" size={14} color="#6b7280" />
                <Text style={styles.footerText} numberOfLines={1}>
                  {item.address}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Safe helper to render item status text to avoid scoping issues inside renderItem
  const renderReportItemStatusText = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Filter and Search section */}
      <View style={styles.topSection}>
        <Text style={styles.pageHeaderTitle}>My Reports</Text>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search reports..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => fetchReports()}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => { setSearchQuery(''); setTimeout(() => fetchReports(), 50); }}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Feed Area */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#0c9c8c" />
        </View>
      ) : (
        <FlatList
          data={reports}
          renderItem={renderReportItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#0c9c8c']}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={60} color="#d1d5db" />
              <Text style={styles.emptyTitle}>No reports found</Text>
              <Text style={styles.emptyText}>
                {filterType === 'my'
                  ? "You haven't submitted any reports yet."
                  : 'Be the first to report local community issues!'}
              </Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/reports/create')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={30} color="#ffffff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  topSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pageHeaderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1f2937',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100, // Safe buffer for FAB
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  cardImage: {
    width: '100%',
    height: 180,
  },
  placeholderImageContainer: {
    width: '100%',
    height: 140,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 30,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    marginBottom: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 12,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0c9c8c',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0c9c8c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});
