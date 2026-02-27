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
  TextInput,
  Switch,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "../src/context/ThemeContext";
import { useAuth } from "../src/context/AuthContext";
import { supabase } from "../src/services/supabase";
import ClassesMissableCard from "../src/components/ClassesMissableCard";

export default function CourseDetailScreen() {
  const router = useRouter();
  const { courseId } = useLocalSearchParams();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add Report Modal
  const [showAddReport, setShowAddReport] = useState(false);
  const [classDate, setClassDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [classHeld, setClassHeld] = useState(true);
  const [attended, setAttended] = useState(true);
  const [addingReport, setAddingReport] = useState(false);

  // Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCourseData = useCallback(async () => {
    try {
      // Fetch course
      const { data: courseData } = await supabase
        .from("courses")
        .select("*")
        .eq("id", courseId)
        .single();

      // Fetch attendance
      const { data: attendanceData } = await supabase
        .from("attendance")
        .select("*")
        .eq("course_id", courseId)
        .order("class_date", { ascending: false });

      const held = (attendanceData || []).filter((a) => a.class_held === 1).length;
      const att = (attendanceData || []).filter((a) => a.class_attended === 1).length;

      setCourse({
        ...courseData,
        num_of_classes_held: held,
        num_of_classes_attended: att,
        percentage: held > 0 ? Math.round((att / held) * 100) : 0,
      });

      setAttendance(attendanceData || []);
    } catch (e) {
      console.error("Error fetching course:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCourseData();
  };

  const handleAddReport = async () => {
    setAddingReport(true);
    try {
      await supabase.from("attendance").insert({
        course_id: courseId,
        class_date: classDate.toISOString().split("T")[0],
        class_held: classHeld ? 1 : 0,
        class_attended: classHeld && attended ? 1 : 0,
        user_id: user.id,
      });

      setShowAddReport(false);
      setClassHeld(true);
      setAttended(true);
      setClassDate(new Date());
      fetchCourseData();
      Alert.alert("Success", "Report added!");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setAddingReport(false);
    }
  };

  const openEditModal = () => {
    setEditTitle(course.course_title);
    setEditDepartment(course.department || "");
    setEditDescription(course.description || "");
    setEditPriority(course.priority || false);
    setShowEditModal(true);
  };

  const handleEditCourse = async () => {
    if (!editTitle.trim()) {
      Alert.alert("Error", "Course title is required");
      return;
    }

    setIsEditing(true);
    try {
      await supabase
        .from("courses")
        .update({
          course_title: editTitle,
          department: editDepartment,
          description: editDescription,
          priority: editPriority,
        })
        .eq("id", courseId);

      setShowEditModal(false);
      fetchCourseData();
      Alert.alert("Success", "Course updated!");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteCourse = async () => {
    setIsDeleting(true);
    try {
      // Delete attendance records first
      await supabase.from("attendance").delete().eq("course_id", courseId);
      // Delete course
      await supabase.from("courses").delete().eq("id", courseId);

      Alert.alert("Success", "Course deleted!");
      router.back();
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsDeleting(false);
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

  const getAttendanceColor = (percentage) => {
    return percentage >= 75 ? theme.success : theme.danger;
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

  if (!course) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={{ color: theme.text }}>Course not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}>
            <Text style={{ color: theme.primary }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={openEditModal} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowDeleteModal(true)} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>🗑️</Text>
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
        {/* Course Info */}
        <View style={[styles.courseCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.courseHeader}>
            <Text style={[styles.courseName, { color: theme.text }]}>{course.course_title}</Text>
            <View
              style={[
                styles.percentageBadge,
                { backgroundColor: course.percentage >= 75 ? `${theme.success}20` : `${theme.danger}20` },
              ]}
            >
              <Text style={[styles.percentageText, { color: getAttendanceColor(course.percentage) }]}>
                {course.percentage}%
              </Text>
            </View>
          </View>

          {course.department && (
            <Text style={[styles.department, { color: theme.textMuted }]}>📚 {course.department}</Text>
          )}

          {course.description && (
            <Text style={[styles.description, { color: theme.textSecondary }]}>{course.description}</Text>
          )}

          {course.priority && (
            <View style={[styles.priorityBadge, { backgroundColor: `${theme.warning}20` }]}>
              <Text style={{ color: theme.warning, fontWeight: "600" }}>⭐ Compulsory Course</Text>
            </View>
          )}

          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.statValue, { color: theme.text }]}>{course.num_of_classes_held}</Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Classes Held</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{course.num_of_classes_attended}</Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Attended</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.statValue, { color: getAttendanceColor(course.percentage) }]}>
                {course.num_of_classes_held - course.num_of_classes_attended}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>Missed</Text>
            </View>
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
        </View>

        {/* Classes Missable Card */}
        <ClassesMissableCard course={course} />

        {/* Add Report Button */}
        <TouchableOpacity
          style={[styles.addReportBtn, { backgroundColor: theme.primary }]}
          onPress={() => setShowAddReport(true)}
        >
          <Text style={styles.addReportBtnText}>+ Add Attendance Report</Text>
        </TouchableOpacity>

        {/* Attendance History */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Attendance History</Text>

          {attendance.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No attendance records yet</Text>
            </View>
          ) : (
            attendance.map((record) => (
              <View
                key={record.id}
                style={[styles.historyCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <Text style={[styles.historyDate, { color: theme.text }]}>{formatDate(record.class_date)}</Text>
                <View style={styles.historyBadges}>
                  <View style={[styles.badge, record.class_held === 1 ? styles.badgeGreen : styles.badgeRed]}>
                    <Text style={styles.badgeText}>{record.class_held === 1 ? "✓ Held" : "✗ Not Held"}</Text>
                  </View>
                  {record.class_held === 1 && (
                    <View style={[styles.badge, record.class_attended === 1 ? styles.badgeGreen : styles.badgeRed]}>
                      <Text style={styles.badgeText}>{record.class_attended === 1 ? "✓ Present" : "✗ Absent"}</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Add Report Modal */}
      <Modal visible={showAddReport} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>📝 Add Report</Text>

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

            <View style={[styles.summaryBox, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.summaryTitle, { color: theme.text }]}>Summary</Text>
              <Text style={[styles.summaryText, { color: theme.textSecondary }]}>
                {classHeld ? (attended ? "✅ You attended this class" : "❌ You missed this class") : "📭 Class was not held"}
              </Text>
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]}
                onPress={() => setShowAddReport(false)}
              >
                <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary }, addingReport && { opacity: 0.7 }]}
                onPress={handleAddReport}
                disabled={addingReport}
              >
                {addingReport ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add Report</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Course Modal */}
      <Modal visible={showEditModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>✏️ Edit Course</Text>

            <Text style={[styles.label, { color: theme.text }]}>Course Title *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="e.g., Data Structures"
              placeholderTextColor={theme.inputPlaceholder}
            />

            <Text style={[styles.label, { color: theme.text }]}>Department</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={editDepartment}
              onChangeText={setEditDepartment}
              placeholder="e.g., Computer Science"
              placeholderTextColor={theme.inputPlaceholder}
            />

            <Text style={[styles.label, { color: theme.text }]}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Brief description"
              placeholderTextColor={theme.inputPlaceholder}
              multiline
              numberOfLines={3}
            />

            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.switchLabel, { color: theme.text }]}>⭐ Compulsory Course</Text>
                <Text style={[styles.switchHint, { color: theme.textMuted }]}>Mark if this is a required course</Text>
              </View>
              <Switch
                value={editPriority}
                onValueChange={setEditPriority}
                trackColor={{ true: `${theme.primary}80` }}
                thumbColor={editPriority ? theme.primary : "#6b7280"}
              />
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.primary }, isEditing && { opacity: 0.7 }]}
                onPress={handleEditCourse}
                disabled={isEditing}
              >
                {isEditing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>🗑️ Delete Course?</Text>
            <Text style={[styles.deleteWarning, { color: theme.textSecondary }]}>
              Are you sure you want to delete "{course.course_title}"? This will also delete all attendance records for this course. This action cannot be undone.
            </Text>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.danger }, isDeleting && { opacity: 0.7 }]}
                onPress={handleDeleteCourse}
                disabled={isDeleting}
              >
                {isDeleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Delete</Text>}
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
  backBtn: {
    padding: 4,
  },
  backText: {
    color: "#10b981",
    fontSize: 16,
    fontWeight: "600",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    padding: 8,
  },
  iconBtnText: {
    fontSize: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  courseCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  courseName: {
    fontSize: 22,
    fontWeight: "700",
    flex: 1,
    marginRight: 12,
  },
  percentageBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  department: {
    fontSize: 14,
    marginTop: 12,
  },
  description: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  priorityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 12,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 12,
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
  addReportBtn: {
    marginTop: 16,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  addReportBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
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
    fontSize: 40,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
  },
  historyCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  historyDate: {
    fontSize: 14,
    fontWeight: "600",
  },
  historyBadges: {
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
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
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
  deleteWarning: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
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
