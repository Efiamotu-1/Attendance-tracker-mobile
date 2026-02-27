import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../context/ThemeContext";
import { getCourses, deleteCourse } from "../services/apiCourses";

import { useRouter } from 'expo-router';

export default function CoursesScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const {
    data: courses = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["courses"],
    queryFn: getCourses,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCourse,
    onSuccess: () => {
      queryClient.invalidateQueries(["courses"]);
      Alert.alert("Success", "Course deleted successfully");
    },
    onError: (error) => {
      Alert.alert("Error", error.message);
    },
  });

  const handleDelete = (courseId, courseName) => {
    Alert.alert(
      "Delete Course",
      `Are you sure you want to delete "${courseName}"? This will also delete all attendance records for this course.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(courseId),
        },
      ]
    );
  };

  const getAttendanceColor = (percentage) => {
    return percentage >= 75 ? theme.success : theme.danger;
  };

  const renderCourse = ({ item: course }) => (
    <TouchableOpacity
      style={[
        styles.courseCard,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
      onPress={() =>
        router.push({ pathname: '/course-detail', params: { courseId: course.id } })
      }
      onLongPress={() => handleDelete(course.id, course.course_title)}
    >
      <View style={styles.courseHeader}>
        <View style={styles.courseInfo}>
          <Text style={[styles.courseName, { color: theme.text }]} numberOfLines={1}>
            {course.course_title}
          </Text>
          {course.department && (
            <Text style={[styles.department, { color: theme.textMuted }]}>
              {course.department}
            </Text>
          )}
        </View>
        <View
          style={[
            styles.percentageBadge,
            {
              backgroundColor:
                course.percentage >= 75
                  ? `${theme.success}20`
                  : `${theme.danger}20`,
            },
          ]}
        >
          <Text
            style={[
              styles.percentageText,
              { color: getAttendanceColor(course.percentage) },
            ]}
          >
            {course.percentage}%
          </Text>
        </View>
      </View>

      {course.course_description && (
        <Text
          style={[styles.description, { color: theme.textSecondary }]}
          numberOfLines={2}
        >
          {course.course_description}
        </Text>
      )}

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {course.num_of_classes_held}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>
            Classes Held
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {course.num_of_classes_attended}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>
            Attended
          </Text>
        </View>
        <View style={styles.stat}>
          <Text
            style={[
              styles.statValue,
              { color: course.course_priority ? theme.warning : theme.textMuted },
            ]}
          >
            {course.course_priority ? "⭐" : "—"}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>
            Priority
          </Text>
        </View>
      </View>

      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${course.percentage}%`,
                backgroundColor: getAttendanceColor(course.percentage),
              },
            ]}
          />
        </View>
      </View>

      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Long press to delete
      </Text>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📚</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        No Courses Yet
      </Text>
      <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
        Add your first course to start tracking attendance
      </Text>
      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.primary }]}
        onPress={() => router.push('/add-course')}
      >
        <Text style={styles.addButtonText}>Add Course</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          📚 My Courses
        </Text>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: theme.primary }]}
          onPress={() => router.push('/add-course')}
        >
          <Text style={styles.headerButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={courses}
        renderItem={renderCourse}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={!isLoading && renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={theme.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  headerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  headerButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  courseCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  courseInfo: {
    flex: 1,
    marginRight: 12,
  },
  courseName: {
    fontSize: 18,
    fontWeight: "bold",
  },
  department: {
    fontSize: 13,
    marginTop: 2,
  },
  percentageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  description: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: "row",
    marginTop: 16,
    gap: 16,
  },
  stat: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  progressBarContainer: {
    marginTop: 16,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  hint: {
    fontSize: 11,
    marginTop: 12,
    textAlign: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 64,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  addButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
