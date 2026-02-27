import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../../src/context/ThemeContext";
import { useAuth } from "../../src/context/AuthContext";
import { supabase } from "../../src/services/supabase";
import LineGraph from "../../src/components/LineGraph";

// ============ GETTING STARTED TIPS COMPONENT ============
function GettingStartedTips() {
  const { theme } = useTheme();
  const router = useRouter();
  
  const tips = [
    "Create a course for each subject you're enrolled in",
    "Log attendance after each class for accurate tracking",
    "Aim for at least 70% attendance in each course",
    "Review your stats weekly to stay on track",
  ];

  return (
    <View style={[styles.gettingStartedCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.gettingStartedHeader}>
        <Text style={styles.gettingStartedIcon}>💡</Text>
        <Text style={[styles.gettingStartedTitle, { color: theme.text }]}>Getting Started Tips</Text>
      </View>
      <View style={styles.tipsGrid}>
        {tips.map((tip, index) => (
          <View key={index} style={[styles.tipCard, { backgroundColor: theme.cardSecondary, borderColor: theme.border }]}>
            <View style={[styles.tipNumber, { backgroundColor: theme.primary }]}>
              <Text style={styles.tipNumberText}>{index + 1}</Text>
            </View>
            <Text style={[styles.tipText, { color: theme.text }]}>{tip}</Text>
          </View>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.ctaButton, { backgroundColor: theme.primary }]}
        onPress={() => router.push("/(tabs)/courses")}
        activeOpacity={0.8}
      >
        <Text style={styles.ctaButtonText}>➕ Create Your First Course</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const { data: coursesData } = await supabase
        .from("courses")
        .select("*")
        .eq("user_id", user.id);

      const coursesWithStats = await Promise.all(
        (coursesData || []).map(async (course) => {
          const { data: attendance } = await supabase
            .from("attendance")
            .select("*")
            .eq("course_id", course.id);

          const held = (attendance || []).filter((a) => a.class_held === 1).length;
          const att = (attendance || []).filter((a) => a.class_attended === 1).length;

          return {
            ...course,
            num_of_classes_held: held,
            num_of_classes_attended: att,
            percentage: held > 0 ? Math.round((att / held) * 100) : 0,
          };
        })
      );

      setCourses(coursesWithStats);

      // Fetch reports/attendance records
      const { data: reportsData } = await supabase
        .from("attendance")
        .select("*")
        .eq("user_id", user.id);

      setReports(reportsData || []);
    } catch (e) {
      console.error("Error fetching data:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user) fetchData();
  }, [user, fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // Stats
  const totalCourses = courses.length;
  const totalReports = reports.length;
  const coursesAtRisk = courses.filter((c) => c.percentage < 70).length;

  const userName = user?.user_metadata?.name || user?.email?.split("@")[0] || "Student";
  const userInitial = userName.charAt(0).toUpperCase();

  const getAttendanceColor = (percentage) => {
    return percentage >= 70 ? theme.success : theme.danger;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top"]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.logo}>📊</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Dashboard</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={toggleTheme} style={styles.iconButton}>
            <Text style={styles.iconText}>{isDark ? "☀️" : "🌙"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={signOut} style={styles.iconButton}>
            <Text style={styles.iconText}>🚪</Text>
          </TouchableOpacity>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Text style={styles.avatarText}>{userInitial}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {/* Welcome Card */}
        <View style={[styles.welcomeCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.welcomeText, { color: theme.textSecondary }]}>Welcome back,</Text>
          <Text style={[styles.userName, { color: theme.text }]}>{userName} 👋</Text>
          <Text style={[styles.welcomeSubtext, { color: theme.textMuted }]}>
            Track your attendance and stay on top of your classes
          </Text>
        </View>

        {/* Check if all stats are zero (new user) */}
        {!loading && totalCourses === 0 && totalReports === 0 && coursesAtRisk === 0 ? (
          <GettingStartedTips />
        ) : (
          <>
            {/* Stats Grid - Only show cards with non-zero values */}
            <View style={styles.statsGrid}>
              {totalCourses > 0 && (
                <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={styles.statIcon}>📚</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{totalCourses}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Courses</Text>
                </View>
              )}

              {totalReports > 0 && (
                <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={styles.statIcon}>📋</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{totalReports}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Reports</Text>
                </View>
              )}

              {coursesAtRisk > 0 && (
                <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={styles.statIcon}>⚠️</Text>
                  <Text style={[styles.statValue, { color: theme.danger }]}>
                    {coursesAtRisk}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>At Risk</Text>
                </View>
              )}
            </View>

            {/* Line Graph */}
            {courses.length > 0 && <LineGraph courses={courses} />}

            {/* Course Performance */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>📈 Course Performance</Text>

              {courses.length === 0 ? (
                <>
                  <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.emptyText, { color: theme.textMuted }]}>No courses yet. Add one!</Text>
                  </View>
                  <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border, marginTop: 12 }]}>
                    <Text style={[styles.emptyText, { color: theme.textMuted }]}>Add courses to see attendance chart</Text>
                  </View>
                </>
              ) : (
                courses.map((course) => (
                  <TouchableOpacity
                    key={course.id}
                    style={[styles.courseCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                    onPress={() => router.push({ pathname: "/course-detail", params: { courseId: course.id } })}
                  >
                    <View style={styles.courseHeader}>
                      <Text style={[styles.courseName, { color: theme.text }]} numberOfLines={1}>
                        {course.course_title}
                      </Text>
                      <View
                        style={[
                          styles.percentageBadge,
                          { backgroundColor: course.percentage >= 70 ? `${theme.success}20` : `${theme.danger}20` },
                        ]}
                      >
                        <Text style={[styles.percentageText, { color: getAttendanceColor(course.percentage) }]}>
                          {course.percentage}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.courseStats}>
                      <Text style={[styles.courseStatText, { color: theme.textMuted }]}>
                        {course.num_of_classes_attended}/{course.num_of_classes_held} classes attended
                      </Text>
                    </View>
                    <View style={styles.progressBarContainer}>
                      <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${course.percentage}%`, backgroundColor: getAttendanceColor(course.percentage) },
                          ]}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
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
  gettingStartedCard: {
    borderRadius: 16,
    padding: 20,
    paddingBottom: 24,
    marginTop: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  gettingStartedHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  gettingStartedIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  gettingStartedTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  tipsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  tipCard: {
    width: "48%",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  tipNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  tipNumberText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
  },
  tipText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  ctaButton: {
    marginTop: 24,
    width: "100%",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  ctaButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
