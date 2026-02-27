import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { getCourses } from "../services/apiCourses";

const { width } = Dimensions.get("window");

export default function DashboardScreen({ navigation }) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();

  const {
    data: courses = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["courses"],
    queryFn: getCourses,
  });

  // Calculate stats
  const totalCourses = courses.length;
  const coursesAtRisk = courses.filter((c) => c.percentage < 70).length;
  const averageAttendance =
    totalCourses > 0
      ? Math.round(
          courses.reduce((sum, c) => sum + c.percentage, 0) / totalCourses
        )
      : 0;

  const userName = user?.user_metadata?.name || user?.email?.split("@")[0] || "Student";
  const userInitial = userName.charAt(0).toUpperCase();

  const getAttendanceColor = (percentage) => {
    return percentage >= 70 ? theme.success : theme.danger;
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.logo}>📊</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Dashboard
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={toggleTheme} style={styles.iconButton}>
            <Text style={styles.iconText}>{isDark ? "☀️" : "🌙"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={signOut} style={styles.iconButton}>
            <Text style={styles.iconText}>🚪</Text>
          </TouchableOpacity>
          <View
            style={[styles.avatar, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.avatarText}>{userInitial}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={theme.primary}
          />
        }
      >
        {/* Welcome Card */}
        <View
          style={[
            styles.welcomeCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.welcomeText, { color: theme.textSecondary }]}>
            Welcome back,
          </Text>
          <Text style={[styles.userName, { color: theme.text }]}>
            {userName} 👋
          </Text>
          <Text style={[styles.welcomeSubtext, { color: theme.textMuted }]}>
            Track your attendance and stay on top of your classes
          </Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>📚</Text>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {totalCourses}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Total Courses
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>📈</Text>
            <Text style={[styles.statValue, { color: theme.primary }]}>
              {averageAttendance}%
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Avg Attendance
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={styles.statIcon}>⚠️</Text>
            <Text
              style={[
                styles.statValue,
                { color: coursesAtRisk > 0 ? theme.danger : theme.success },
              ]}
            >
              {coursesAtRisk}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              At Risk
            </Text>
          </View>
        </View>

        {/* Course Performance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Course Performance
          </Text>

          {isLoading ? (
            <View
              style={[
                styles.loadingCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.loadingText, { color: theme.textMuted }]}>
                Loading courses...
              </Text>
            </View>
          ) : courses.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No courses yet
              </Text>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.primary }]}
                onPress={() => navigation.navigate("AddCourse")}
              >
                <Text style={styles.addButtonText}>Add Your First Course</Text>
              </TouchableOpacity>
            </View>
          ) : (
            courses.map((course) => (
              <TouchableOpacity
                key={course.id}
                style={[
                  styles.courseCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
                onPress={() =>
                  navigation.navigate("CourseDetail", { courseId: course.id })
                }
              >
                <View style={styles.courseHeader}>
                  <Text
                    style={[styles.courseName, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {course.course_title}
                  </Text>
                  <View
                    style={[
                      styles.percentageBadge,
                      {
                        backgroundColor:
                          course.percentage >= 70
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
                <View style={styles.courseStats}>
                  <Text style={[styles.courseStatText, { color: theme.textMuted }]}>
                    {course.num_of_classes_attended}/{course.num_of_classes_held}{" "}
                    classes attended
                  </Text>
                </View>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      { backgroundColor: theme.border },
                    ]}
                  >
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
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Quick Actions
          </Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={() => navigation.navigate("AddCourse")}
            >
              <Text style={styles.actionIcon}>➕</Text>
              <Text style={[styles.actionText, { color: theme.text }]}>
                Add Course
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={() => navigation.navigate("AddReport")}
            >
              <Text style={styles.actionIcon}>📝</Text>
              <Text style={[styles.actionText, { color: theme.text }]}>
                Add Report
              </Text>
            </TouchableOpacity>
          </View>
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
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  logo: {
    fontSize: 24,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    padding: 8,
  },
  iconText: {
    fontSize: 20,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  welcomeCard: {
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
  },
  welcomeText: {
    fontSize: 14,
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 4,
  },
  welcomeSubtext: {
    fontSize: 14,
    marginTop: 8,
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
    fontSize: 12,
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
  loadingText: {
    fontSize: 14,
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
    fontSize: 16,
    marginBottom: 16,
  },
  addButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  courseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  courseName: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    marginRight: 12,
  },
  percentageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  courseStats: {
    marginTop: 8,
  },
  courseStatText: {
    fontSize: 13,
  },
  progressBarContainer: {
    marginTop: 12,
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
  actionsGrid: {
    flexDirection: "row",
    gap: 12,
  },
  actionCard: {
    flex: 1,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  bottomPadding: {
    height: 32,
  },
});
