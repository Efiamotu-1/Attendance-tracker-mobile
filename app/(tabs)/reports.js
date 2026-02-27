import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "../../src/context/ThemeContext";
import { useAuth } from "../../src/context/AuthContext";
import { supabase } from "../../src/services/supabase";

export default function ReportsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adding, setAdding] = useState(false);

  // Form state
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [classDate, setClassDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [classHeld, setClassHeld] = useState(true);
  const [attended, setAttended] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      // Fetch courses
      const { data: coursesData } = await supabase
        .from("courses")
        .select("*")
        .eq("user_id", user.id);
      setCourses(coursesData || []);

      // Fetch reports with course info
      const { data: reportsData } = await supabase
        .from("attendance")
        .select("*, courses(course_title)")
        .eq("user_id", user.id)
        .order("class_date", { ascending: false });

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

  const handleAddReport = async () => {
    if (!selectedCourseId) {
      Alert.alert("Error", "Please select a course");
      return;
    }

    setAdding(true);
    try {
      const { error } = await supabase.from("attendance").insert({
        course_id: selectedCourseId,
        class_date: classDate.toISOString().split("T")[0],
        class_held: classHeld ? 1 : 0,
        class_attended: classHeld && attended ? 1 : 0,
        user_id: user.id,
      });

      if (error) throw error;

      Alert.alert("Success", "Report added!");
      setShowAddModal(false);
      setSelectedCourseId("");
      setClassDate(new Date());
      setClassHeld(true);
      setAttended(true);
      fetchData();
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setAdding(false);
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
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
          <Text style={styles.logo}>📝</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Reports</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={toggleTheme} style={styles.iconButton}>
            <Text style={styles.iconText}>{isDark ? "☀️" : "🌙"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: theme.primary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Text style={styles.addBtnText}>+ Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {reports.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No reports yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textMuted }]}>
              {courses.length === 0
                ? "Add a course first, then start logging attendance"
                : "Start logging your class attendance"}
            </Text>
            {courses.length > 0 && (
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.primary }]}
                onPress={() => setShowAddModal(true)}
              >
                <Text style={styles.addButtonText}>Add Report</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          reports.map((report) => (
            <View
              key={report.id}
              style={[styles.reportCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <View style={styles.reportHeader}>
                <Text style={[styles.reportDate, { color: theme.text }]}>{formatDate(report.class_date)}</Text>
                <View style={styles.badges}>
                  <View style={[styles.badge, report.class_held === 1 ? styles.badgeGreen : styles.badgeRed]}>
                    <Text style={styles.badgeText}>{report.class_held === 1 ? "✓ Held" : "✗ Not Held"}</Text>
                  </View>
                  {report.class_held === 1 && (
                    <View style={[styles.badge, report.class_attended === 1 ? styles.badgeGreen : styles.badgeRed]}>
                      <Text style={styles.badgeText}>{report.class_attended === 1 ? "✓ Present" : "✗ Absent"}</Text>
                    </View>
                  )}
                </View>
              </View>
              <Text style={[styles.courseName, { color: theme.textSecondary }]}>
                {report.courses?.course_title || "Unknown Course"}
              </Text>
            </View>
          ))
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Add Report Modal */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>📝 Add Report</Text>

            {/* Course Selection */}
            <Text style={[styles.label, { color: theme.text }]}>Select Course *</Text>
            <ScrollView style={[styles.courseSelector, { backgroundColor: theme.inputBg }]} nestedScrollEnabled>
              {courses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  style={[
                    styles.courseOpt,
                    { borderBottomColor: theme.border },
                    selectedCourseId === course.id && styles.courseOptSel,
                  ]}
                  onPress={() => setSelectedCourseId(course.id)}
                >
                  <Text style={[styles.courseOptText, { color: theme.text }]}>{course.course_title}</Text>
                  {selectedCourseId === course.id && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Date Picker */}
            <Text style={[styles.label, { color: theme.text }]}>Class Date</Text>
            <TouchableOpacity
              style={[styles.datePickerBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.datePickerText, { color: theme.text }]}>
                {classDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </Text>
              <Text style={styles.datePickerIcon}>📅</Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={classDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(event, selectedDate) => {
                  setShowDatePicker(Platform.OS === "ios");
                  if (selectedDate) setClassDate(selectedDate);
                }}
                maximumDate={new Date()}
              />
            )}

            {/* Class Held Switch */}
            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.switchLabel, { color: theme.text }]}>📚 Class was held</Text>
                <Text style={[styles.switchHint, { color: theme.textMuted }]}>Was there a class on this day?</Text>
              </View>
              <Switch
                value={classHeld}
                onValueChange={setClassHeld}
                trackColor={{ true: `${theme.primary}80` }}
                thumbColor={classHeld ? theme.primary : "#6b7280"}
              />
            </View>

            {/* Attended Switch */}
            {classHeld && (
              <View style={styles.switchRow}>
                <View>
                  <Text style={[styles.switchLabel, { color: theme.text }]}>✅ I attended</Text>
                  <Text style={[styles.switchHint, { color: theme.textMuted }]}>Did you attend this class?</Text>
                </View>
                <Switch
                  value={attended}
                  onValueChange={setAttended}
                  trackColor={{ true: `${theme.primary}80` }}
                  thumbColor={attended ? theme.primary : "#6b7280"}
                />
              </View>
            )}

            {/* Summary */}
            <View style={[styles.summaryBox, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.summaryTitle, { color: theme.text }]}>Summary</Text>
              <Text style={[styles.summaryText, { color: theme.textSecondary }]}>
                {classHeld ? (attended ? "✅ You attended this class" : "❌ You missed this class") : "📭 Class was not held"}
              </Text>
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary }, adding && { opacity: 0.7 }]}
                onPress={handleAddReport}
                disabled={adding}
              >
                {adding ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add Report</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    gap: 12,
  },
  iconButton: {
    padding: 8,
  },
  iconText: {
    fontSize: 20,
  },
  addBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    borderWidth: 1,
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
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
  },
  reportDate: {
    fontSize: 16,
    fontWeight: "600",
  },
  badges: {
    flexDirection: "row",
    gap: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeGreen: {
    backgroundColor: "#10b981",
    borderWidth: 1,
    borderColor: "#059669",
  },
  badgeRed: {
    backgroundColor: "#ef4444",
    borderWidth: 1,
    borderColor: "#dc2626",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#fff",
  },
  courseName: {
    fontSize: 14,
    marginTop: 8,
  },
  bottomPadding: {
    height: 32,
  },
  // Modal styles
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    borderRadius: 20,
    padding: 24,
    maxHeight: "90%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  courseSelector: {
    maxHeight: 150,
    borderRadius: 12,
    marginBottom: 16,
  },
  courseOpt: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
  },
  courseOptSel: {
    backgroundColor: "rgba(16,185,129,0.15)",
  },
  courseOptText: {
    fontSize: 15,
  },
  checkmark: {
    color: "#10b981",
    fontSize: 18,
    fontWeight: "bold",
  },
  datePickerBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  datePickerText: {
    fontSize: 16,
  },
  datePickerIcon: {
    fontSize: 20,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 8,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  switchHint: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryBox: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  summaryText: {
    fontSize: 14,
  },
  modalBtns: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    alignItems: "stretch",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  cancelText: {
    fontWeight: "600",
    fontSize: 16,
  },
  button: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
