import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Image,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ReportsService } from '../../src/services/reports-service';
import { CommentsService } from '../../src/services/comments-service';
import { useAuth } from '../../src/store/auth-context';
import { Report, Comment } from '../../src/types';
import { API_URL } from '../../src/services/api';

import { MapView, Marker } from '../../src/components/MapWrapper';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [report, setReport] = useState<Report | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  const fetchDetails = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      if (!id) return;
      
      // Fetch details in parallel
      const [reportData, commentsData] = await Promise.all([
        ReportsService.getReportById(id),
        CommentsService.getComments(id),
      ]);

      setReport(reportData);
      setComments(commentsData || []);
    } catch (error) {
      console.log('Failed to fetch details', error);
      Alert.alert('Error', 'Failed to retrieve report details. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDetails(true);
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !id) return;

    setSubmittingComment(true);
    try {
      const comment = await CommentsService.addComment(id, newComment.trim());
      setComments((prev) => [comment, ...prev]);
      setNewComment('');
    } catch (error) {
      console.log('Failed to add comment', error);
      Alert.alert('Error', 'Failed to submit comment. Please try again.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = (commentId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to permanently delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await CommentsService.deleteComment(commentId);
              setComments((prev) => prev.filter((c) => c.id !== commentId));
            } catch (error) {
              console.log('Failed to delete comment', error);
              Alert.alert('Error', 'Failed to delete comment. Please try again.');
            }
          },
        },
      ]
    );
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#0c9c8c" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="alert-circle-outline" size={60} color="#9ca3af" />
        <Text style={styles.emptyTitle}>Report Not Found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = getStatusBadgeColor(report.status);
  const imageUrl = getFullImageUrl(report.image_url);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#0c9c8c']}
            />
          }
        >
          {/* Main Image */}
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.reportImage} />
          ) : (
            <View style={styles.placeholderImageContainer}>
              <Ionicons name="image-outline" size={60} color="#9ca3af" />
              <Text style={styles.placeholderImageText}>No photo attached</Text>
            </View>
          )}

          {/* Details Card */}
          <View style={styles.detailsCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
                <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
                  {report.status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
              <Text style={styles.dateText}>{formatDate(report.created_at)}</Text>
            </View>

            <Text style={styles.title}>{report.title}</Text>
            
            <View style={styles.metaRow}>
              <View style={styles.metaBadge}>
                <Ionicons name="folder-open-outline" size={14} color="#0c9c8c" />
                <Text style={styles.metaBadgeText}>{report.category_name || report.category?.name || 'Issue'}</Text>
              </View>
              <View style={styles.authorBadge}>
                <Ionicons name="person-circle-outline" size={16} color="#6b7280" />
                <Text style={styles.authorText}>By {report.full_name || report.user?.full_name || 'Anonymous'}</Text>
              </View>
            </View>

            <Text style={styles.sectionHeader}>Description</Text>
            <Text style={styles.descriptionText}>{report.description}</Text>

            {/* Address info if available */}
            {report.address && (
              <View style={styles.addressSection}>
                <Text style={styles.sectionHeader}>Incident Location</Text>
                <View style={styles.addressRow}>
                  <Ionicons name="location-sharp" size={18} color="#0c9c8c" />
                  <Text style={styles.addressText}>{report.address}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Map Preview if coords exist */}
          {report.latitude && report.longitude && (
            <View style={styles.mapCard}>
              <Text style={styles.sectionHeader}>Map View</Text>
              <View style={styles.mapContainer}>
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: Number(report.latitude),
                    longitude: Number(report.longitude),
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.004,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                >
                  <Marker
                    coordinate={{
                      latitude: Number(report.latitude),
                      longitude: Number(report.longitude),
                    }}
                    pinColor="#0c9c8c"
                  />
                </MapView>
              </View>
            </View>
          )}

          {/* Comments Section */}
          <View style={styles.commentsCard}>
            <Text style={styles.commentsSectionHeader}>Comments ({comments.length})</Text>

            {/* Comments List */}
            {comments.length > 0 ? (
              <View style={styles.commentsList}>
                {comments.map((comment) => {
                  const isOwner = comment.user_id === user?.id;
                  const authorName = comment.author_name || comment.user?.full_name || 'Anonymous';
                  const avatarUrl = comment.author_avatar || comment.user?.profile_picture;
                  
                  return (
                    <View key={comment.id} style={styles.commentItem}>
                      <View style={styles.commentHeader}>
                        <View style={styles.commentUserRow}>
                          <View style={styles.commentAvatar}>
                            {avatarUrl ? (
                              <Image 
                                source={{ uri: getFullImageUrl(avatarUrl) || undefined }} 
                                style={styles.commentAvatarImage} 
                              />
                            ) : (
                              <Text style={styles.commentAvatarText}>
                                {authorName.charAt(0).toUpperCase()}
                              </Text>
                            )}
                          </View>
                          <View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.commentUserName}>{authorName}</Text>
                              {comment.role && ['admin', 'super_admin'].includes(comment.role) && (
                                <View style={styles.commentRoleBadge}>
                                  <Text style={styles.commentRoleBadgeText}>
                                    {comment.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.commentDate}>
                              {formatDate(comment.created_at)}
                            </Text>
                          </View>
                        </View>

                        {/* Owner delete button */}
                        {isOwner && (
                          <TouchableOpacity onPress={() => handleDeleteComment(comment.id)}>
                            <Ionicons name="trash-outline" size={18} color="#dc2626" />
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text style={styles.commentContent}>{comment.content}</Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.noCommentsContainer}>
                <Ionicons name="chatbubbles-outline" size={32} color="#d1d5db" />
                <Text style={styles.noCommentsText}>No comments yet. Start the conversation!</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Input Bar Fixed bottom */}
        <View style={styles.inputBarContainer}>
          <TextInput
            style={styles.commentInput}
            placeholder="Write a comment..."
            placeholderTextColor="#9ca3af"
            value={newComment}
            onChangeText={setNewComment}
            multiline
            maxLength={250}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !newComment.trim() && styles.sendBtnDisabled]}
            onPress={handleAddComment}
            disabled={!newComment.trim() || submittingComment}
          >
            {submittingComment ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="arrow-up" size={20} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 20,
  },
  backBtn: {
    backgroundColor: '#0c9c8c',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  reportImage: {
    width: '100%',
    height: 240,
  },
  placeholderImageContainer: {
    width: '100%',
    height: 180,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  placeholderImageText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  detailsCard: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 30,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  dateText: {
    fontSize: 13,
    color: '#9ca3af',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1f2937',
    lineHeight: 28,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e6f5f3',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  metaBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0c9c8c',
  },
  authorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  authorText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4b5563',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 20,
  },
  addressSection: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 16,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 4,
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 18,
  },
  mapCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  mapContainer: {
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  commentsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  commentsSectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  commentsList: {
    gap: 16,
  },
  commentItem: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  commentAvatarText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4b5563',
  },
  commentAvatarImage: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  commentRoleBadge: {
    backgroundColor: '#e6f5f3',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  commentRoleBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#0c9c8c',
    textTransform: 'uppercase',
  },
  commentUserName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#374151',
  },
  commentDate: {
    fontSize: 10,
    color: '#9ca3af',
  },
  commentContent: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  noCommentsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  noCommentsText: {
    fontSize: 13,
    color: '#9ca3af',
    textAlign: 'center',
  },
  inputBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: '#1f2937',
    maxHeight: 80,
  },
  sendBtn: {
    backgroundColor: '#0c9c8c',
    borderRadius: 20,
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#9ca3af',
  },
});
