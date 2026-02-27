import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../context/ThemeContext";
import { getCourse, getCourseAttendance } from "../services/apiCourses";

export default function CourseDetailScreen({ route, navigation }) {
  const { courseId } = route.params;
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function CourseDetailScreen() {
  const router = useRouter();
  const { courseId } = useLocalSearchParams();
  const { theme } = useTheme();

  const {
    data: course,
    isLoading: courseLoading,
    refetch: refetchCourse,
  } = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => getCourse(courseId),
  });

  const {
    data: attendance = [],
    isLoading: attendanceLoading,
    refetch: refetchAttendance,
  } = useQuery({
    queryKey: ["courseAttendance", courseId],
    queryFn: () => getCourseAttendance(courseId),
  });

  const refetch = () => {
    refetchCourse();
    refetchAttendance();
  };

  const getAttendanceColor = (percentage) => {
    return percentage >= 75 ? theme.success : theme.danger;
  };

  // Calculate classes that can be missed while staying above 75%
  const calculateMissableClasses = () => {
    if (!course) return 0;
    const { num_of_classes_held, num_of_classes_attended } = course;
    if (num_of_classes_held === 0) return 0;

    // Formula: (attended - 0.75 * held) / 0.75
    const missable = Math.floor(
      (num_of_classes_attended - 0.75 * num_of_classes_held) / 0.75
    );
    return Math.max(0, missable);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (courseLoading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.textMuted }]}>
            Loading course...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.backText, { color: theme.primary }]}>
            ← Back
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.addReportButton, { backgroundColor: theme.primary }]}
          onPress={() =>
            navigation.navigate("AddReport", { defaultCourseId: courseId })
          }
        >
          <Text style={styles.addReportText}>+ Add Report</Text>
          router.push({ pathname: '/add-report', params: { defaultCourseId: courseId } })
        </TouchableOpacity>
      </View>

            router.push({ pathname: '/add-report', params: { defaultCourseId: courseId } })
        style={styles.content}
        showsVerticalScrollIndicator={false}
                  onPress={() => router.back()}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={refetch}
            tintColor={theme.primary}
          />
        }
      >
        {/* Course Info Card */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.titleRow}>
            <Text style={[styles.courseTitle, { color: theme.text }]}>
              {course?.course_title}
            </Text>
            {course?.course_priority && (
              <Text style={styles.priorityBadge}>⭐ Priority</Text>
            )}
          </View>

          {course?.department && (
            <Text style={[styles.department, { color: theme.textMuted }]}>
              {course.department}
            </Text>
          )}

          {course?.course_description && (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {course.course_description}
            </Text>
          )}

          {/* Main Percentage */}
          <View style={styles.percentageContainer}>
            <Text
              style={[
                styles.mainPercentage,
                { color: getAttendanceColor(course?.percentage || 0) },
              ]}
            >
              {course?.percentage || 0}%
            </Text>
            <Text style={[styles.percentageLabel, { color: theme.textMuted }]}>
              Attendance Rate
            </Text>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <View
              style={[styles.progressBar, { backgroundColor: theme.border }]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${course?.percentage || 0}%`,
                    backgroundColor: getAttendanceColor(course?.percentage || 0),
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>📅</Text>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {course?.num_of_classes_held || 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              Classes Held
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>✅</Text>
            <Text style={[styles.statValue, { color: theme.success }]}>
              {course?.num_of_classes_attended || 0}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              Attended
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>🎯</Text>
            <Text
              style={[
                styles.statValue,
                {
                  color:
                    calculateMissableClasses() > 0
                      ? theme.success
                      : theme.danger,
                },
              ]}
            >
              {calculateMissableClasses()}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              Can Miss
            </Text>
          </View>
        </View>

        {/* Attendance History */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Attendance History
          </Text>

          {attendanceLoading ? (
            <View
              style={[
                styles.loadingCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.loadingText, { color: theme.textMuted }]}>
                Loading attendance...
              </Text>
            </View>
          ) : attendance.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No attendance records yet
              </Text>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.primary }]}
                onPress={() =>
                  navigation.navigate("AddReport", { defaultCourseId: courseId })
                }
              >
                <Text style={styles.addButtonText}>Add First Report</Text>
              </TouchableOpacity>
            </View>
          ) : (
            attendance.map((record) => (
              <View
                key={record.id}
                style={[
                  styles.attendanceCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <View style={styles.attendanceRow}>
                  <Text style={[styles.attendanceDate, { color: theme.text }]}>
                    {formatDate(record.class_date)}
                  </Text>
                  <View style={styles.statusBadges}>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            record.class_held === 1
                              ? `${theme.success}20`
                              : `${theme.danger}20`,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              record.class_held === 1
                                ? theme.success
                                : theme.danger,
                          },
                        ]}
                      >
                        {record.class_held === 1 ? "Held" : "Not Held"}
                      </Text>
                    </View>
                    {record.class_held === 1 && (
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              record.class_attended === 1
                                ? `${theme.success}20`
                                : `${theme.danger}20`,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                record.class_attended === 1
                                  ? theme.success
                                  : theme.danger,
                            },
                          ]}
                        >
                          {record.class_attended === 1 ? "Present" : "Absent"}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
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
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 16,
    fontWeight: "600",
  },
  addReportButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addReportText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 14,
  },
  infoCard: {
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  courseTitle: {
    fontSize: 24,
    fontWeight: "bold",
  },
  priorityBadge: {
    fontSize: 12,
    backgroundColor: "#f59e0b20",
    color: "#f59e0b",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  department: {
    fontSize: 14,
    marginTop: 4,
  },
  description: {
    fontSize: 14,
    marginTop: 12,
    lineHeight: 20,
  },
  percentageContainer: {
    alignItems: "center",
    marginTop: 24,
  },
  mainPercentage: {
    fontSize: 56,
    fontWeight: "bold",
  },
  percentageLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  progressBarContainer: {
    marginTop: 16,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  loadingCard: {
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
  },
  emptyCard: {
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    marginBottom: 16,
  },
  addButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  attendanceCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
  },
  attendanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  attendanceDate: {
    fontSize: 14,
    fontWeight: "600",
  },
  statusBadges: {
    flexDirection: "row",
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  bottomPadding: {
    height: 32,
  },
});
