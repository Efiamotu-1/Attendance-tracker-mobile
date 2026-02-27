import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TextInput,
  Switch,
  ActivityIndicator,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NavigationContext } from "../../App";
import { getCourses, createCourse, deleteCourse } from "../services/apiCourses";
import { getReports, addReport } from "../services/apiReports";

// Tab Components
function DashboardTab({ courses, isLoading, refetch, isRefetching, setActiveTab }) {
  const { user, signOut } = useContext(NavigationContext);
  
  const totalCourses = courses?.length || 0;
  const coursesAtRisk = courses?.filter((c) => c.percentage < 70).length || 0;
  const averageAttendance = totalCourses > 0
    ? Math.round(courses.reduce((sum, c) => sum + c.percentage, 0) / totalCourses)
    : 0;

  const userName = user?.user_metadata?.name || user?.email?.split("@")[0] || "Student";
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <ScrollView
      style={styles.tabContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#10b981" />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{userName} 👋</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={signOut} style={styles.logoutButton}>
            <Text style={styles.logoutText}>🚪</Text>
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userInitial}</Text>
          </View>
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📚</Text>
          <Text style={styles.statValue}>{totalCourses}</Text>
          <Text style={styles.statLabel}>Courses</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📈</Text>
          <Text style={[styles.statValue, { color: "#10b981" }]}>{averageAttendance}%</Text>
          <Text style={styles.statLabel}>Average</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⚠️</Text>
          <Text style={[styles.statValue, { color: coursesAtRisk > 0 ? "#ef4444" : "#10b981" }]}>
            {coursesAtRisk}
          </Text>
          <Text style={styles.statLabel}>At Risk</Text>
        </View>
      </View>

      {/* Course Performance */}
      <Text style={styles.sectionTitle}>Course Performance</Text>
      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color="#10b981" />
        </View>
      ) : courses?.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyText}>No courses yet</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => setActiveTab("courses")}>
            <Text style={styles.addButtonText}>Add Your First Course</Text>
          </TouchableOpacity>
        </View>
      ) : (
        courses?.map((course) => (
          <View key={course.id} style={styles.courseCard}>
            <View style={styles.courseHeader}>
              <Text style={styles.courseName} numberOfLines={1}>{course.course_title}</Text>
              <View style={[
                styles.percentageBadge,
                { backgroundColor: course.percentage >= 70 ? "#10b98120" : "#ef444420" }
              ]}>
                <Text style={[
                  styles.percentageText,
                  { color: course.percentage >= 70 ? "#10b981" : "#ef4444" }
                ]}>
                  {course.percentage}%
                </Text>
              </View>
            </View>
            <Text style={styles.courseStats}>
              {course.num_of_classes_attended}/{course.num_of_classes_held} classes attended
            </Text>
            <View style={styles.progressBar}>
              <View style={[
                styles.progressFill,
                { 
                  width: `${course.percentage}%`,
                  backgroundColor: course.percentage >= 70 ? "#10b981" : "#ef4444"
                }
              ]} />
            </View>
          </View>
        ))
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

function CoursesTab({ courses, isLoading, refetch, isRefetching }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [courseTitle, setCourseTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState(false);
  
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: createCourse,
    onSuccess: () => {
      queryClient.invalidateQueries(["courses"]);
      setShowAddModal(false);
      setCourseTitle("");
      setDepartment("");
      setDescription("");
      setPriority(false);
      Alert.alert("Success", "Course created!");
    },
    onError: (error) => Alert.alert("Error", error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCourse,
    onSuccess: () => {
      queryClient.invalidateQueries(["courses"]);
      Alert.alert("Success", "Course deleted");
    },
    onError: (error) => Alert.alert("Error", error.message),
  });

  const handleAddCourse = () => {
    if (!courseTitle.trim()) {
      Alert.alert("Error", "Please enter a course title");
      return;
    }
    createMutation.mutate({
      courseTitle: courseTitle.trim(),
      courseDescription: description.trim(),
      department: department.trim(),
      coursePriority: priority,
    });
  };

  const handleDelete = (id, name) => {
    Alert.alert("Delete Course", `Delete "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(id) },
    ]);
  };

  return (
    <View style={styles.tabContent}>
      {/* Header */}
      <View style={styles.tabHeader}>
        <Text style={styles.tabTitle}>📚 My Courses</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#10b981" />
        }
      >
        {isLoading ? (
          <ActivityIndicator color="#10b981" style={{ marginTop: 50 }} />
        ) : courses?.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyText}>No courses yet</Text>
          </View>
        ) : (
          courses?.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={styles.courseCardFull}
              onLongPress={() => handleDelete(course.id, course.course_title)}
            >
              <View style={styles.courseHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.courseName}>{course.course_title}</Text>
                  {course.department && (
                    <Text style={styles.courseDept}>{course.department}</Text>
                  )}
                </View>
                <View style={[
                  styles.percentageBadge,
                  { backgroundColor: course.percentage >= 70 ? "#10b98120" : "#ef444420" }
                ]}>
                  <Text style={[
                    styles.percentageText,
                    { color: course.percentage >= 70 ? "#10b981" : "#ef4444" }
                  ]}>
                    {course.percentage}%
                  </Text>
                </View>
              </View>
              <View style={styles.courseStatsRow}>
                <Text style={styles.courseStatItem}>📅 {course.num_of_classes_held} held</Text>
                <Text style={styles.courseStatItem}>✅ {course.num_of_classes_attended} attended</Text>
                {course.course_priority && <Text style={styles.courseStatItem}>⭐ Priority</Text>}
              </View>
              <View style={styles.progressBar}>
                <View style={[
                  styles.progressFill,
                  { 
                    width: `${course.percentage}%`,
                    backgroundColor: course.percentage >= 70 ? "#10b981" : "#ef4444"
                  }
                ]} />
              </View>
              <Text style={styles.hintText}>Long press to delete</Text>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Add Course Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Course</Text>
            
            <Text style={styles.label}>Course Title *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g., Introduction to CS"
              placeholderTextColor="#6b7280"
              value={courseTitle}
              onChangeText={setCourseTitle}
            />
            
            <Text style={styles.label}>Department</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g., Computer Science"
              placeholderTextColor="#6b7280"
              value={department}
              onChangeText={setDepartment}
            />
            
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.modalInput, { height: 80 }]}
              placeholder="Brief description..."
              placeholderTextColor="#6b7280"
              value={description}
              onChangeText={setDescription}
              multiline={true}
            />
            
            <View style={styles.switchRow}>
              <Text style={styles.label}>⭐ Priority Course</Text>
              <Switch
                value={priority}
                onValueChange={setPriority}
                trackColor={{ false: "#374151", true: "#10b98180" }}
                thumbColor={priority ? "#10b981" : "#6b7280"}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, createMutation.isPending && { opacity: 0.7 }]}
                onPress={handleAddCourse}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Create</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ReportsTab({ courses }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [classDate, setClassDate] = useState(new Date().toISOString().split("T")[0]);
  const [classHeld, setClassHeld] = useState(true);
  const [attended, setAttended] = useState(true);
  
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["reports"],
    queryFn: getReports,
  });

  const addMutation = useMutation({
    mutationFn: addReport,
    onSuccess: () => {
      queryClient.invalidateQueries(["reports"]);
      queryClient.invalidateQueries(["courses"]);
      setShowAddModal(false);
      setSelectedCourse("");
      setClassHeld(true);
      setAttended(true);
      Alert.alert("Success", "Report added!");
    },
    onError: (error) => Alert.alert("Error", error.message),
  });

  const handleAddReport = () => {
    if (!selectedCourse) {
      Alert.alert("Error", "Please select a course");
      return;
    }
    addMutation.mutate({
      courseId: selectedCourse,
      classDate,
      held: classHeld,
      attended: classHeld ? attended : false,
    });
  };

  const courseMap = courses?.reduce((acc, c) => ({ ...acc, [c.id]: c.course_title }), {}) || {};

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  return (
    <View style={styles.tabContent}>
      <View style={styles.tabHeader}>
        <Text style={styles.tabTitle}>📋 Reports</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#10b981" />
        }
      >
        {isLoading ? (
          <ActivityIndicator color="#10b981" style={{ marginTop: 50 }} />
        ) : reports.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>No reports yet</Text>
          </View>
        ) : (
          reports.map((report) => (
            <View key={report.id} style={styles.reportCard}>
              <View style={styles.reportHeader}>
                <Text style={styles.reportCourse} numberOfLines={1}>
                  {courseMap[report.course_id] || "Unknown"}
                </Text>
                <Text style={styles.reportDate}>{formatDate(report.class_date)}</Text>
              </View>
              <View style={styles.badgeRow}>
                <View style={[
                  styles.badge,
                  { backgroundColor: report.class_held === 1 ? "#10b98120" : "#ef444420" }
                ]}>
                  <Text style={{ color: report.class_held === 1 ? "#10b981" : "#ef4444", fontSize: 12 }}>
                    {report.class_held === 1 ? "✓ Held" : "✗ Not Held"}
                  </Text>
                </View>
                {report.class_held === 1 && (
                  <View style={[
                    styles.badge,
                    { backgroundColor: report.class_attended === 1 ? "#10b98120" : "#ef444420" }
                  ]}>
                    <Text style={{ color: report.class_attended === 1 ? "#10b981" : "#ef4444", fontSize: 12 }}>
                      {report.class_attended === 1 ? "✓ Present" : "✗ Absent"}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Add Report Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Report</Text>
            
            <Text style={styles.label}>Course *</Text>
            <ScrollView style={styles.courseSelector} horizontal={false}>
              {courses?.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  style={[
                    styles.courseOption,
                    selectedCourse === course.id && styles.courseOptionSelected
                  ]}
                  onPress={() => setSelectedCourse(course.id)}
                >
                  <Text style={[
                    styles.courseOptionText,
                    selectedCourse === course.id && { color: "#10b981" }
                  ]}>
                    {course.course_title}
                  </Text>
                  {selectedCourse === course.id && <Text style={{ color: "#10b981" }}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
            
            <Text style={styles.label}>Date</Text>
            <TextInput
              style={styles.modalInput}
              value={classDate}
              onChangeText={setClassDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#6b7280"
            />
            
            <View style={styles.switchRow}>
              <Text style={styles.label}>📅 Class Was Held</Text>
              <Switch
                value={classHeld}
                onValueChange={setClassHeld}
                trackColor={{ false: "#374151", true: "#10b98180" }}
                thumbColor={classHeld ? "#10b981" : "#6b7280"}
              />
            </View>
            
            {classHeld && (
              <View style={styles.switchRow}>
                <Text style={styles.label}>✅ I Attended</Text>
                <Switch
                  value={attended}
                  onValueChange={setAttended}
                  trackColor={{ false: "#374151", true: "#10b98180" }}
                  thumbColor={attended ? "#10b981" : "#6b7280"}
                />
              </View>
            )}
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, addMutation.isPending && { opacity: 0.7 }]}
                onPress={handleAddReport}
                disabled={addMutation.isPending}
              >
                {addMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Add</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Main App Component
export default function MainApp() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const { data: courses = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["courses"],
    queryFn: getCourses,
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Tab Content */}
      {activeTab === "dashboard" && (
        <DashboardTab
          courses={courses}
          isLoading={isLoading}
          refetch={refetch}
          isRefetching={isRefetching}
          setActiveTab={setActiveTab}
        />
      )}
      {activeTab === "courses" && (
        <CoursesTab
          courses={courses}
          isLoading={isLoading}
          refetch={refetch}
          isRefetching={isRefetching}
        />
      )}
      {activeTab === "reports" && <ReportsTab courses={courses} />}

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab("dashboard")}
        >
          <Text style={[styles.tabIcon, activeTab === "dashboard" && styles.tabIconActive]}>📊</Text>
          <Text style={[styles.tabLabel, activeTab === "dashboard" && styles.tabLabelActive]}>
            Dashboard
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab("courses")}
        >
          <Text style={[styles.tabIcon, activeTab === "courses" && styles.tabIconActive]}>📚</Text>
          <Text style={[styles.tabLabel, activeTab === "courses" && styles.tabLabelActive]}>
            Courses
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab("reports")}
        >
          <Text style={[styles.tabIcon, activeTab === "reports" && styles.tabIconActive]}>📋</Text>
          <Text style={[styles.tabLabel, activeTab === "reports" && styles.tabLabelActive]}>
            Reports
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0f1a",
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  welcomeText: {
    color: "#9ca3af",
    fontSize: 14,
  },
  userName: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    fontSize: 20,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#10b981",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#374151",
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
  },
  statLabel: {
    color: "#6b7280",
    fontSize: 12,
    marginTop: 4,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  loadingCard: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#374151",
  },
  emptyCard: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#374151",
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: "#9ca3af",
    fontSize: 16,
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: "#10b981",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  courseCard: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#374151",
  },
  courseCardFull: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#374151",
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  courseName: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    marginRight: 12,
  },
  courseDept: {
    color: "#6b7280",
    fontSize: 13,
    marginTop: 2,
  },
  percentageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: "700",
  },
  courseStats: {
    color: "#6b7280",
    fontSize: 13,
    marginTop: 8,
  },
  courseStatsRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 8,
  },
  courseStatItem: {
    color: "#6b7280",
    fontSize: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: "#374151",
    borderRadius: 3,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  hintText: {
    color: "#4b5563",
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#111827",
    borderTopWidth: 1,
    borderTopColor: "#374151",
    paddingVertical: 8,
    paddingBottom: 24,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  tabIcon: {
    fontSize: 24,
    opacity: 0.5,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabLabel: {
    color: "#6b7280",
    fontSize: 12,
    marginTop: 4,
  },
  tabLabelActive: {
    color: "#10b981",
  },
  tabHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  tabTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
  },
  addBtn: {
    backgroundColor: "#10b981",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  reportCard: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#374151",
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  reportCourse: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  reportDate: {
    color: "#6b7280",
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#374151",
  },
  modalTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  label: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: "#1f2937",
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#ffffff",
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#374151",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  submitBtn: {
    flex: 1,
    backgroundColor: "#10b981",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  courseSelector: {
    maxHeight: 150,
    backgroundColor: "#1f2937",
    borderRadius: 12,
    marginBottom: 16,
  },
  courseOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#374151",
  },
  courseOptionSelected: {
    backgroundColor: "#10b98120",
  },
  courseOptionText: {
    color: "#ffffff",
    fontSize: 14,
  },
});
