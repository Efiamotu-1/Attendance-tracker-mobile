import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "../context/ThemeContext";
import { getReports } from "../services/apiReports";
import { getCourses } from "../services/apiCourses";

export default function ReportsScreen({ navigation }) {
  const { theme } = useTheme();

  const {
    data: reports = [],
    isLoading: reportsLoading,
    refetch: refetchReports,
    isRefetching,
  } = useQuery({
    queryKey: ["reports"],
    queryFn: getReports,
  });

  const { data: courses = [] } = useQuery({
    queryKey: ["courses"],
    queryFn: getCourses,
  });

  // Create a map of course IDs to course names
  const courseMap = courses.reduce((acc, course) => {
    acc[course.id] = course.course_title;
    return acc;
  }, {});

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderReport = ({ item: report }) => (
    <View
      style={[
        styles.reportCard,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.reportHeader}>
        <Text style={[styles.courseName, { color: theme.text }]} numberOfLines={1}>
          {courseMap[report.course_id] || "Unknown Course"}
        </Text>
        <Text style={[styles.reportDate, { color: theme.textMuted }]}>
          {formatDate(report.class_date)}
        </Text>
      </View>

      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                report.class_held === 1
                  ? `${theme.success}20`
                  : `${theme.danger}20`,
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: report.class_held === 1 ? theme.success : theme.danger,
              },
            ]}
          >
            {report.class_held === 1 ? "✓ Class Held" : "✗ Class Not Held"}
          </Text>
        </View>

        {report.class_held === 1 && (
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  report.class_attended === 1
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
                    report.class_attended === 1 ? theme.success : theme.danger,
                },
              ]}
            >
              {report.class_attended === 1 ? "✓ Present" : "✗ Absent"}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        No Reports Yet
      </Text>
      <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
        Start tracking your attendance by adding reports
      </Text>
      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.primary }]}
        onPress={() => navigation.navigate("AddReport")}
      >
        <Text style={styles.addButtonText}>Add Report</Text>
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
          📋 Attendance Reports
        </Text>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: theme.primary }]}
          onPress={() => navigation.navigate("AddReport")}
        >
          <Text style={styles.headerButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Summary */}
      {reports.length > 0 && (
        <View style={styles.statsContainer}>
          <View
            style={[
              styles.statPill,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statPillValue, { color: theme.text }]}>
              {reports.length}
            </Text>
            <Text style={[styles.statPillLabel, { color: theme.textMuted }]}>
              Total
            </Text>
          </View>
          <View
            style={[
              styles.statPill,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statPillValue, { color: theme.success }]}>
              {reports.filter((r) => r.class_attended === 1).length}
            </Text>
            <Text style={[styles.statPillLabel, { color: theme.textMuted }]}>
              Present
            </Text>
          </View>
          <View
            style={[
              styles.statPill,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.statPillValue, { color: theme.danger }]}>
              {
                reports.filter(
                  (r) => r.class_held === 1 && r.class_attended === 0
                ).length
              }
            </Text>
            <Text style={[styles.statPillLabel, { color: theme.textMuted }]}>
              Absent
            </Text>
          </View>
        </View>
      )}

      <FlatList
        data={reports}
        renderItem={renderReport}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={!reportsLoading && renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetchReports}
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
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  statPillValue: {
    fontSize: 16,
    fontWeight: "bold",
  },
  statPillLabel: {
    fontSize: 12,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  reportCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  courseName: {
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginRight: 12,
  },
  reportDate: {
    fontSize: 12,
  },
  statusRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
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
