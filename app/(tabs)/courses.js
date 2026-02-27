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
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../../src/context/ThemeContext";
import { useAuth } from "../../src/context/AuthContext";
import { supabase } from "../../src/services/supabase";

export default function CoursesScreen() {
  const router = useRouter();
  const { theme, isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adding, setAdding] = useState(false);

  // Form state
  const [courseTitle, setCourseTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState(false);

  const fetchCourses = useCallback(async () => {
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
    } catch (e) {
      console.error("Error fetching courses:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user) fetchCourses();
  }, [user, fetchCourses]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCourses();
  };

  const handleAddCourse = async () => {
    if (!courseTitle.trim()) {
      Alert.alert("Error", "Course title is required");
      return;
    }

    setAdding(true);
    try {
      const { error } = await supabase.from("courses").insert({
        course_title: courseTitle,
        department,
        description,
        priority,
        user_id: user.id,
      });

      if (error) throw error;

      Alert.alert("Success", "Course added!");
      setShowAddModal(false);
      setCourseTitle("");
      setDepartment("");
      setDescription("");
      setPriority(false);
      fetchCourses();
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setAdding(false);
    }
  };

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
          <Text style={styles.logo}>📚</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Courses</Text>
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
        {courses.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No courses yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textMuted }]}>
              Add your first course to start tracking attendance
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.primary }]}
              onPress={() => setShowAddModal(true)}
            >
              <Text style={styles.addButtonText}>Add Course</Text>
            </TouchableOpacity>
          </View>
        ) : (
          courses.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={[styles.courseCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => router.push({ pathname: "/course-detail", params: { courseId: course.id } })}
            >
              <View style={styles.courseHeader}>
                <View style={styles.courseInfo}>
                  <Text style={[styles.courseName, { color: theme.text }]} numberOfLines={1}>
                    {course.course_title}
                  </Text>
                  {course.priority && (
                    <View style={[styles.priorityBadge, { backgroundColor: `${theme.warning}20` }]}>
                      <Text style={{ color: theme.warning, fontSize: 10, fontWeight: "600" }}>⭐ Required</Text>
                    </View>
                  )}
                </View>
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

              {course.department && (
                <Text style={[styles.department, { color: theme.textMuted }]}>{course.department}</Text>
              )}

              <View style={styles.statsRow}>
                <Text style={[styles.statText, { color: theme.textSecondary }]}>
                  📅 {course.num_of_classes_held} classes held
                </Text>
                <Text style={[styles.statText, { color: theme.textSecondary }]}>
                  ✅ {course.num_of_classes_attended} attended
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

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Add Course Modal */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>➕ Add New Course</Text>

            <Text style={[styles.label, { color: theme.text }]}>Course Title *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={courseTitle}
              onChangeText={setCourseTitle}
              placeholder="e.g., Data Structures"
              placeholderTextColor={theme.inputPlaceholder}
            />

            <Text style={[styles.label, { color: theme.text }]}>Department</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={department}
              onChangeText={setDepartment}
              placeholder="e.g., Computer Science"
              placeholderTextColor={theme.inputPlaceholder}
            />

            <Text style={[styles.label, { color: theme.text }]}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Brief description of the course"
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
                value={priority}
                onValueChange={setPriority}
                trackColor={{ true: `${theme.primary}80` }}
                thumbColor={priority ? theme.primary : "#6b7280"}
              />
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
                onPress={handleAddCourse}
                disabled={adding}
              >
                {adding ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add Course</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
  courseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  priorityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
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
  department: {
    fontSize: 13,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 12,
  },
  statText: {
    fontSize: 12,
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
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
