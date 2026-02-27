import React, { useState, useEffect, useMemo, createContext, useContext } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Modal,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Svg, { Line, Path, Circle, Text as SvgText, G, Defs, LinearGradient, Stop } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./src/services/supabase";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ============ THEME CONTEXT ============
const ThemeContext = createContext();

const colors = {
  dark: {
    background: "#0a0f1a",
    card: "#111827",
    cardSecondary: "#1f2937",
    primary: "#10b981",
    text: "#ffffff",
    textSecondary: "#9ca3af",
    textMuted: "#6b7280",
    border: "#374151",
    danger: "#ef4444",
    success: "#10b981",
    inputBg: "#1f2937",
  },
  light: {
    background: "#f3f4f6",
    card: "#ffffff",
    cardSecondary: "#f9fafb",
    primary: "#059669",
    text: "#111827",
    textSecondary: "#4b5563",
    textMuted: "#6b7280",
    border: "#e5e7eb",
    danger: "#dc2626",
    success: "#059669",
    inputBg: "#ffffff",
  },
};

function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("theme").then((savedTheme) => {
      if (savedTheme !== null) setIsDark(savedTheme === "dark");
    });
  }, []);

  const toggleTheme = async () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    await AsyncStorage.setItem("theme", newTheme ? "dark" : "light");
  };

  const theme = isDark ? colors.dark : colors.light;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, theme }}>
      {children}
    </ThemeContext.Provider>
  );
}

function useTheme() {
  return useContext(ThemeContext);
}

// ============ GETTING STARTED TIPS COMPONENT ============
function GettingStartedTips({ onNavigateToCourses }) {
  const { theme } = useTheme();
  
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
        onPress={onNavigateToCourses}
        activeOpacity={0.8}
      >
        <Text style={styles.ctaButtonText}>Create Your First Course</Text>
      </TouchableOpacity>
    </View>
  );
}

// ============ LINE GRAPH COMPONENT ============
function LineGraph({ courses }) {
  const { theme, isDark } = useTheme();
  
  const data = useMemo(() => {
    if (!courses || courses.length === 0) return [];
    return courses.map((course) => ({
      id: course.id,
      label: course.course_title,
      value: course.percentage || 0,
    }));
  }, [courses]);

  const avgAttendance = useMemo(() => {
    if (data.length === 0) return 0;
    return Math.round(data.reduce((acc, d) => acc + d.value, 0) / data.length);
  }, [data]);

  if (data.length === 0) {
    return (
      <View style={[styles.graphEmpty, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.graphEmptyText, { color: theme.textMuted }]}>Add courses to see attendance chart</Text>
      </View>
    );
  }

  const width = SCREEN_WIDTH - 48;
  const height = 220;
  const padding = { top: 20, right: 20, bottom: 50, left: 45 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const yLabels = [100, 70, 50, 25, 0];

  const points = data.map((d, i) => {
    const x = padding.left + (data.length === 1 ? chartWidth / 2 : (i / (data.length - 1)) * chartWidth);
    const y = padding.top + chartHeight - (d.value / 100) * chartHeight;
    return { x, y, ...d };
  });

  const generatePath = () => {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const tension = 0.3;
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      path += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }
    return path;
  };

  const generateAreaPath = () => {
    const linePath = generatePath();
    if (!linePath || points.length === 0) return "";
    const bottomY = padding.top + chartHeight;
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  };

  const linePath = generatePath();
  const areaPath = generateAreaPath();
  const lineColor = theme.primary;

  return (
    <View style={[styles.graphContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.graphHeader}>
        <Text style={[styles.graphTitle, { color: theme.text }]}>📈 Course Attendance</Text>
        <View style={[styles.avgBadge, { backgroundColor: avgAttendance >= 70 ? `${theme.success}20` : `${theme.danger}20` }]}>
          <Text style={{ color: avgAttendance >= 70 ? theme.success : theme.danger, fontSize: 12, fontWeight: "600" }}>
            Avg: {avgAttendance}%
          </Text>
        </View>
      </View>

      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={lineColor} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={lineColor} stopOpacity="0.05" />
          </LinearGradient>
        </Defs>

        {yLabels.map((label) => {
          const y = padding.top + chartHeight - (label / 100) * chartHeight;
          return (
            <G key={label}>
              <Line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke={theme.border} strokeWidth="1" />
              <SvgText x={padding.left - 10} y={y + 4} fill={theme.textMuted} fontSize="11" textAnchor="end" fontWeight="500">
                {label}
              </SvgText>
            </G>
          );
        })}

        <Line
          x1={padding.left}
          y1={padding.top + chartHeight - 0.70 * chartHeight}
          x2={width - padding.right}
          y2={padding.top + chartHeight - 0.70 * chartHeight}
          stroke={theme.danger}
          strokeWidth="1.5"
          strokeDasharray="6,4"
          opacity={0.7}
        />

        <Path d={areaPath} fill="url(#areaGradient)" />
        <Path d={linePath} fill="none" stroke={lineColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((point, i) => (
          <G key={i}>
            <Circle cx={point.x} cy={point.y} r="8" fill={point.value >= 70 ? theme.success : theme.danger} opacity={0.2} />
            <Circle cx={point.x} cy={point.y} r="5" fill={point.value >= 70 ? theme.success : theme.danger} stroke={theme.background} strokeWidth="2" />
          </G>
        ))}

        {points.map((point, i) => {
          const maxLen = data.length > 4 ? 6 : 10;
          const label = point.label.length > maxLen ? point.label.substring(0, maxLen) + ".." : point.label;
          return (
            <SvgText key={i} x={point.x} y={height - 10} fill={theme.textSecondary} fontSize="10" textAnchor="middle">
              {label}
            </SvgText>
          );
        })}
      </Svg>

      <View style={styles.graphLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>≥70% Safe</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.danger }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>{"<70% At Risk"}</Text>
        </View>
      </View>
    </View>
  );
}

// ============ CLASSES MISSABLE CARD ============
function ClassesMissableCard({ course }) {
  const { theme } = useTheme();
  const held = course.num_of_classes_held || 0;
  const attended = course.num_of_classes_attended || 0;
  const percentage = course.percentage || 0;

  let canMiss = 0;
  let classesNeeded = 0;
  let status = "neutral";
  let message = "No classes held yet";

  if (held > 0) {
    const maxMissable = Math.floor((4 * attended - 3 * held) / 3);
    canMiss = Math.max(0, maxMissable);
    classesNeeded = Math.max(0, Math.ceil(3 * held - 4 * attended));

    if (percentage >= 70) {
      status = "safe";
      message = canMiss > 0 ? `You can miss ${canMiss} more class${canMiss > 1 ? "es" : ""}` : "Attend next class to stay safe";
    } else {
      status = "danger";
      message = classesNeeded > 1 
        ? `Attend ${classesNeeded} consecutive classes to reach 70%` 
        : `Attend 1 class to reach 70%`;
    }
  }

  return (
    <View style={[styles.missableCard, { backgroundColor: theme.card, borderColor: status === "danger" ? theme.danger : theme.border }]}>
      <View style={styles.missableHeader}>
        <Text style={styles.missableIcon}>🎯</Text>
        <View>
          <Text style={[styles.missableTitle, { color: theme.text }]}>Classes I Can Miss</Text>
          <Text style={[styles.missableSubtitle, { color: theme.textMuted }]}>While staying ≥70%</Text>
        </View>
      </View>
      <View style={styles.missableContent}>
        <Text style={[styles.missableNumber, { color: status === "danger" ? theme.danger : theme.success }]}>
          {status === "danger" ? classesNeeded : canMiss}
        </Text>
        <Text style={[styles.missableLabel, { color: theme.textMuted }]}>{status === "danger" ? "classes to attend" : "classes can miss"}</Text>
      </View>
      <Text style={[styles.missableMessage, { color: status === "danger" ? theme.danger : theme.textSecondary }]}>{message}</Text>
    </View>
  );
}

// ============ COURSE DETAIL MODAL ============
function CourseDetailModal({ course, visible, onClose, onRefresh, user }) {
  const { theme } = useTheme();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddReport, setShowAddReport] = useState(false);
  const [classDate, setClassDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [classHeld, setClassHeld] = useState(true);
  const [attended, setAttended] = useState(true);
  const [addingReport, setAddingReport] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editPriority, setEditPriority] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (visible && course) fetchAttendance();
  }, [visible, course]);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from("attendance").select("*").eq("course_id", course.id).order("class_date", { ascending: false });
      setAttendance(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReport = async () => {
    setAddingReport(true);
    try {
      await supabase.from("attendance").insert({
        course_id: course.id,
        class_date: classDate.toISOString().split("T")[0],
        class_held: classHeld ? 1 : 0,
        class_attended: classHeld && attended ? 1 : 0,
        user_id: user.id,
      });
      setShowAddReport(false);
      setClassHeld(true);
      setAttended(true);
      fetchAttendance();
      onRefresh();
      Alert.alert("Success", "Report added!");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setAddingReport(false);
    }
  };

  const formatDate = (d) => new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  const openEditModal = () => {
    setEditTitle(course.course_title || "");
    setEditDescription(course.course_description || "");
    setEditDepartment(course.department || "");
    setEditPriority(course.course_priority || false);
    setShowEditModal(true);
  };

  const handleEditCourse = async () => {
    if (!editTitle.trim()) return Alert.alert("Error", "Course title is required");
    setIsEditing(true);
    try {
      await supabase.from("courses").update({
        course_title: editTitle.trim(),
        course_description: editDescription.trim(),
        department: editDepartment.trim(),
        course_priority: editPriority,
      }).eq("id", course.id);
      setShowEditModal(false);
      onRefresh();
      Alert.alert("Success", "Course updated!");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteCourse = () => {
    Alert.alert("Delete Course", `Delete "${course.course_title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setIsDeleting(true);
          try {
            await supabase.from("attendance").delete().eq("course_id", course.id);
            await supabase.from("courses").delete().eq("id", course.id);
            onClose();
            onRefresh();
            Alert.alert("Success", "Course deleted!");
          } catch (e) {
            Alert.alert("Error", e.message);
          } finally {
            setIsDeleting(false);
          }
        },
      },
    ]);
  };

  if (!course) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.detailHeader, { borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <Text style={[styles.backBtnText, { color: theme.primary }]}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: theme.cardSecondary, borderColor: theme.border }]} onPress={openEditModal}>
              <Text style={styles.iconBtnText}>✏️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: `${theme.danger}20`, borderColor: `${theme.danger}40` }]} onPress={handleDeleteCourse}>
              <Text style={styles.iconBtnText}>{isDeleting ? "..." : "🗑️"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.addReportBtn, { backgroundColor: theme.primary }]} onPress={() => setShowAddReport(true)}>
              <Text style={styles.addReportBtnText}>+ Report</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.detailContent} showsVerticalScrollIndicator={false}>
          <View style={[styles.courseInfoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.courseInitial, { backgroundColor: `${theme.primary}30` }]}>
              <Text style={[styles.courseInitialText, { color: theme.primary }]}>{course.course_title.charAt(0)}</Text>
            </View>
            <Text style={[styles.detailTitle, { color: theme.text }]}>{course.course_title}</Text>
            {course.department && <Text style={[styles.detailDept, { color: theme.textMuted }]}>{course.department}</Text>}
            {course.course_description && <Text style={[styles.detailDesc, { color: theme.textSecondary }]}>{course.course_description}</Text>}
          </View>

          <View style={styles.statsGrid4}>
            <View style={[styles.statCard4, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={styles.statIcon4}>📅</Text>
              <Text style={[styles.statNum4, { color: theme.text }]}>{course.num_of_classes_held || 0}</Text>
              <Text style={[styles.statLbl4, { color: theme.textMuted }]}>Held</Text>
            </View>
            <View style={[styles.statCard4, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={styles.statIcon4}>✅</Text>
              <Text style={[styles.statNum4, { color: theme.success }]}>{course.num_of_classes_attended || 0}</Text>
              <Text style={[styles.statLbl4, { color: theme.textMuted }]}>Attended</Text>
            </View>
            <View style={[styles.statCard4, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={styles.statIcon4}>📊</Text>
              <Text style={[styles.statNum4, { color: course.percentage >= 70 ? theme.success : theme.danger }]}>{course.percentage || 0}%</Text>
              <Text style={[styles.statLbl4, { color: theme.textMuted }]}>Rate</Text>
            </View>
          </View>

          <ClassesMissableCard course={course} />

          <Text style={[styles.sectionTitle, { color: theme.text }]}>📋 Attendance History</Text>
          {loading ? (
            <ActivityIndicator color={theme.primary} style={{ marginTop: 20 }} />
          ) : attendance.length === 0 ? (
            <View style={[styles.emptyHistory, { backgroundColor: theme.cardSecondary }]}>
              <Text style={[styles.emptyHistoryText, { color: theme.textMuted }]}>No attendance records yet</Text>
            </View>
          ) : (
            attendance.map((a) => (
              <View key={a.id} style={[styles.historyCard, { backgroundColor: theme.cardSecondary }]}>
                <Text style={[styles.historyDate, { color: theme.text }]}>{formatDate(a.class_date)}</Text>
                <View style={styles.historyBadges}>
                  <View style={[styles.historyBadge, a.class_held === 1 ? styles.badgeGreen : styles.badgeRed]}>
                    <Text style={styles.historyBadgeText}>{a.class_held === 1 ? "✓ Held" : "✗ Not Held"}</Text>
                  </View>
                  {a.class_held === 1 && (
                    <View style={[styles.historyBadge, a.class_attended === 1 ? styles.badgeGreen : styles.badgeRed]}>
                      <Text style={styles.historyBadgeText}>{a.class_attended === 1 ? "✓ Present" : "✗ Absent"}</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Add Report Modal */}
        <Modal visible={showAddReport} transparent animationType="fade">
          <View style={styles.modalBg}>
            <View style={[styles.modal, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Report</Text>
              <Text style={[styles.label, { color: theme.text }]}>Date</Text>
              <TouchableOpacity style={[styles.datePickerBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]} onPress={() => setShowDatePicker(true)}>
                <Text style={[styles.datePickerText, { color: theme.text }]}>{classDate.toDateString()}</Text>
                <Text style={styles.datePickerIcon}>📅</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker value={classDate} mode="date" display="spinner" onChange={(e, date) => { setShowDatePicker(Platform.OS === "ios"); if (date) setClassDate(date); }} maximumDate={new Date()} />
              )}
              <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>📅 Class Was Held</Text>
                <Switch value={classHeld} onValueChange={setClassHeld} trackColor={{ true: `${theme.primary}80` }} thumbColor={classHeld ? theme.primary : theme.textMuted} />
              </View>
              {classHeld && (
                <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
                  <Text style={[styles.switchLabel, { color: theme.text }]}>✅ I Attended</Text>
                  <Switch value={attended} onValueChange={setAttended} trackColor={{ true: `${theme.primary}80` }} thumbColor={attended ? theme.primary : theme.textMuted} />
                </View>
              )}
              <View style={styles.modalBtns}>
                <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]} onPress={() => setShowAddReport(false)}>
                  <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }, addingReport && { opacity: 0.7 }]} onPress={handleAddReport} disabled={addingReport}>
                  {addingReport ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Edit Modal */}
        <Modal visible={showEditModal} transparent animationType="fade">
          <View style={styles.modalBg}>
            <View style={[styles.modal, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>✏️ Edit Course</Text>
              <Text style={[styles.label, { color: theme.text }]}>Course Title *</Text>
              <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} value={editTitle} onChangeText={setEditTitle} placeholder="Course title" placeholderTextColor={theme.textMuted} />
              <Text style={[styles.label, { color: theme.text }]}>Department</Text>
              <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} value={editDepartment} onChangeText={setEditDepartment} placeholder="Department" placeholderTextColor={theme.textMuted} />
              <Text style={[styles.label, { color: theme.text }]}>Description</Text>
              <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, height: 80 }]} value={editDescription} onChangeText={setEditDescription} placeholder="Description" placeholderTextColor={theme.textMuted} multiline />
              <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>⭐ Compulsory</Text>
                <Switch value={editPriority} onValueChange={setEditPriority} trackColor={{ true: `${theme.primary}80` }} thumbColor={editPriority ? theme.primary : theme.textMuted} />
              </View>
              <View style={styles.modalBtns}>
                <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]} onPress={() => setShowEditModal(false)}>
                  <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }, isEditing && { opacity: 0.7 }]} onPress={handleEditCourse} disabled={isEditing}>
                  {isEditing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

// ============ AUTH SCREENS ============
function LoginScreen({ onNavigate }) {
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert("Error", "Please fill all fields");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (e) {
      Alert.alert("Login Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.authContent}>
          <Text style={styles.logo}>📊</Text>
          <Text style={[styles.title, { color: theme.primary }]}>AttendanceTracker</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Sign in to continue</Text>

          <View style={[styles.form, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.text }]}>Email</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="Enter your email" placeholderTextColor={theme.textMuted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

            <Text style={[styles.label, { color: theme.text }]}>Password</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="Enter your password" placeholderTextColor={theme.textMuted} value={password} onChangeText={setPassword} secureTextEntry />

            <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary, marginTop: 8 }, loading && styles.buttonDisabled]} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => onNavigate("signup")}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SignupScreen({ onNavigate }) {
  const { theme } = useTheme();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!name || !email || !password) return Alert.alert("Error", "Please fill all fields");
    if (password.length < 6) return Alert.alert("Error", "Password must be at least 6 characters");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
      if (error) throw error;
      Alert.alert("Success", "Check your email to verify!", [{ text: "OK", onPress: () => onNavigate("login") }]);
    } catch (e) {
      Alert.alert("Signup Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.authContent}>
          <Text style={styles.logo}>📊</Text>
          <Text style={[styles.title, { color: theme.primary }]}>Create Account</Text>

          <View style={[styles.form, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.text }]}>Full Name</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="Your name" placeholderTextColor={theme.textMuted} value={name} onChangeText={setName} />

            <Text style={[styles.label, { color: theme.text }]}>Email</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="Your email" placeholderTextColor={theme.textMuted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

            <Text style={[styles.label, { color: theme.text }]}>Password</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="Create password (min 6 chars)" placeholderTextColor={theme.textMuted} value={password} onChangeText={setPassword} secureTextEntry />

            <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary, marginTop: 8 }, loading && styles.buttonDisabled]} onPress={handleSignup} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>Have an account? </Text>
            <TouchableOpacity onPress={() => onNavigate("login")}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============ MAIN APP ============
function MainApp({ user, onSignOut }) {
  const { theme, isDark, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [courses, setCourses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showAddReport, setShowAddReport] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [courseTitle, setCourseTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState(false);

  const [reportCourseId, setReportCourseId] = useState("");
  const [classDate, setClassDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [classHeld, setClassHeld] = useState(true);
  const [attended, setAttended] = useState(true);

  const fetchData = async () => {
    try {
      const { data: coursesData } = await supabase.from("courses").select("*").eq("user_id", user.id);
      const coursesWithStats = await Promise.all(
        (coursesData || []).map(async (course) => {
          const { data: attendance } = await supabase.from("attendance").select("*").eq("course_id", course.id);
          const held = (attendance || []).filter((a) => a.class_held === 1).length;
          const att = (attendance || []).filter((a) => a.class_attended === 1).length;
          return { ...course, num_of_classes_held: held, num_of_classes_attended: att, percentage: held > 0 ? Math.round((att / held) * 100) : 0 };
        })
      );
      setCourses(coursesWithStats);
      const { data: reportsData } = await supabase.from("attendance").select("*").eq("user_id", user.id).order("class_date", { ascending: false });
      setReports(reportsData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const handleAddCourse = async () => {
    if (!courseTitle.trim()) return Alert.alert("Error", "Enter course title");
    try {
      await supabase.from("courses").insert({ course_title: courseTitle, department, course_description: description, course_priority: priority, user_id: user.id });
      setShowAddCourse(false);
      setCourseTitle(""); setDepartment(""); setDescription(""); setPriority(false);
      fetchData();
      Alert.alert("Success", "Course added!");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const handleAddReport = async () => {
    if (!reportCourseId) return Alert.alert("Error", "Select a course");
    try {
      await supabase.from("attendance").insert({ course_id: reportCourseId, class_date: classDate.toISOString().split("T")[0], class_held: classHeld ? 1 : 0, class_attended: classHeld && attended ? 1 : 0, user_id: user.id });
      setShowAddReport(false);
      setReportCourseId(""); setClassHeld(true); setAttended(true);
      fetchData();
      Alert.alert("Success", "Report added!");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  const userName = user?.user_metadata?.name || user?.email?.split("@")[0] || "User";
  const totalCourses = courses.length;
  const totalReports = reports.length;
  const atRisk = courses.filter((c) => c.percentage < 70).length;
  const courseMap = courses.reduce((acc, c) => ({ ...acc, [c.id]: c.course_title }), {});

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}>
        {activeTab === "dashboard" && (
          <>
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.welcomeText, { color: theme.textSecondary }]}>Welcome back,</Text>
                <Text style={[styles.userName, { color: theme.text }]}>{userName} 👋</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity onPress={toggleTheme} style={[styles.logoutBtn, { backgroundColor: theme.cardSecondary }]}>
                  <Text style={{ fontSize: 18 }}>{isDark ? "☀️" : "🌙"}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onSignOut} style={[styles.logoutBtn, { backgroundColor: theme.cardSecondary }]}>
                  <Text style={{ fontSize: 18 }}>🚪</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Check if all stats are zero (new user) */}
            {!loading && totalCourses === 0 && totalReports === 0 && atRisk === 0 ? (
              <GettingStartedTips onNavigateToCourses={() => setActiveTab("courses")} />
            ) : (
              <>
                {/* Stats Row - Only show cards with non-zero values */}
                <View style={styles.statsRow}>
                  {totalCourses > 0 && (
                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Text style={[styles.statNum, { color: theme.text }]}>{totalCourses}</Text>
                      <Text style={[styles.statLbl, { color: theme.textMuted }]}>📚 Courses</Text>
                    </View>
                  )}
                  {totalReports > 0 && (
                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Text style={[styles.statNum, { color: theme.text }]}>{totalReports}</Text>
                      <Text style={[styles.statLbl, { color: theme.textMuted }]}>📋 Reports</Text>
                    </View>
                  )}
                  {atRisk > 0 && (
                    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Text style={[styles.statNum, { color: theme.danger }]}>{atRisk}</Text>
                      <Text style={[styles.statLbl, { color: theme.textMuted }]}>⚠️ At Risk</Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.sectionTitle, { color: theme.text }]}>📈 Course Performance</Text>
                {loading ? <ActivityIndicator color={theme.primary} /> : courses.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}><Text style={[styles.emptyText, { color: theme.textMuted }]}>No courses yet. Add one!</Text></View>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, paddingHorizontal: 16 }}>
                    {courses.map((c) => (
                      <TouchableOpacity key={c.id} style={[styles.courseCardHoriz, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => setSelectedCourse(c)}>
                        <View style={styles.courseCardHeader}>
                          <Text style={[styles.courseCardDept, { color: theme.textMuted, backgroundColor: theme.cardSecondary }]}>{c.department || "N/A"}</Text>
                          <Text style={[styles.courseCardPct, { color: c.percentage >= 70 ? theme.success : theme.danger }]}>{c.percentage}%</Text>
                        </View>
                        <Text style={[styles.courseCardTitle, { color: theme.text }]} numberOfLines={2}>{c.course_title}</Text>
                        <Text style={[styles.courseCardStats, { color: theme.textMuted }]}>{c.num_of_classes_attended}/{c.num_of_classes_held} classes</Text>
                        <View style={[styles.courseCardProgress, { backgroundColor: theme.border }]}>
                          <View style={[styles.courseCardProgressFill, { width: `${c.percentage}%`, backgroundColor: c.percentage >= 70 ? theme.success : theme.danger }]} />
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}

                <LineGraph courses={courses} />
              </>
            )}
          </>
        )}

        {activeTab === "courses" && (
          <>
            <View style={styles.tabHeaderRow}>
              <Text style={[styles.tabTitle, { color: theme.text }]}>📚 My Courses</Text>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: theme.primary }]} onPress={() => setShowAddCourse(true)}><Text style={styles.addBtnText}>+ Add</Text></TouchableOpacity>
            </View>
            {courses.map((c) => (
              <TouchableOpacity key={c.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => setSelectedCourse(c)}>
                <View style={styles.cardHeader}><Text style={[styles.cardTitle, { color: theme.text }]}>{c.course_title}</Text><Text style={[styles.pct, { color: c.percentage >= 70 ? theme.success : theme.danger }]}>{c.percentage}%</Text></View>
                {c.department && <Text style={[styles.cardSub, { color: theme.textMuted }]}>{c.department}</Text>}
                <Text style={[styles.cardStats, { color: theme.textMuted }]}>{c.num_of_classes_attended}/{c.num_of_classes_held} attended</Text>
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}><View style={[styles.progressFill, { width: `${c.percentage}%`, backgroundColor: c.percentage >= 70 ? theme.success : theme.danger }]} /></View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {activeTab === "reports" && (
          <>
            <View style={styles.tabHeaderRow}>
              <Text style={[styles.tabTitle, { color: theme.text }]}>📋 Reports</Text>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: theme.primary }]} onPress={() => setShowAddReport(true)}><Text style={styles.addBtnText}>+ Add</Text></TouchableOpacity>
            </View>
            {reports.map((r) => (
              <View key={r.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.cardHeader}><Text style={[styles.cardTitle, { color: theme.text }]}>{courseMap[r.course_id] || "Unknown"}</Text><Text style={[styles.cardSub, { color: theme.textMuted }]}>{r.class_date}</Text></View>
                <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                  <View style={[styles.badge, r.class_held === 1 ? styles.badgeGreen : styles.badgeRed]}><Text style={styles.badgeText}>{r.class_held === 1 ? "✓ Held" : "✗ Not Held"}</Text></View>
                  {r.class_held === 1 && <View style={[styles.badge, r.class_attended === 1 ? styles.badgeGreen : styles.badgeRed]}><Text style={styles.badgeText}>{r.class_attended === 1 ? "✓ Present" : "✗ Absent"}</Text></View>}
                </View>
              </View>
            ))}
          </>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        {["dashboard", "courses", "reports"].map((tab) => (
          <TouchableOpacity key={tab} style={styles.tab} onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabIcon, { opacity: activeTab === tab ? 1 : 0.5 }]}>{tab === "dashboard" ? "📊" : tab === "courses" ? "📚" : "📋"}</Text>
            <Text style={[styles.tabText, { color: activeTab === tab ? theme.primary : theme.textMuted }]}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <CourseDetailModal course={selectedCourse} visible={!!selectedCourse} onClose={() => setSelectedCourse(null)} onRefresh={fetchData} user={user} />

      {/* Add Course Modal */}
      <Modal visible={showAddCourse} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add New Course</Text>
            <Text style={[styles.label, { color: theme.text }]}>Course Title *</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="e.g., Introduction to CS" placeholderTextColor={theme.textMuted} value={courseTitle} onChangeText={setCourseTitle} />
            <Text style={[styles.label, { color: theme.text }]}>Department</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]} placeholder="e.g., Computer Science" placeholderTextColor={theme.textMuted} value={department} onChangeText={setDepartment} />
            <Text style={[styles.label, { color: theme.text }]}>Description</Text>
            <TextInput style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, height: 80 }]} placeholder="Brief description..." placeholderTextColor={theme.textMuted} value={description} onChangeText={setDescription} multiline />
            <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
              <Text style={[styles.switchLabel, { color: theme.text }]}>⭐ Compulsory Course</Text>
              <Switch value={priority} onValueChange={setPriority} trackColor={{ true: `${theme.primary}80` }} thumbColor={priority ? theme.primary : theme.textMuted} />
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]} onPress={() => setShowAddCourse(false)}><Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={handleAddCourse}><Text style={styles.buttonText}>Create</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Report Modal */}
      <Modal visible={showAddReport} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modal, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Attendance Report</Text>
            <Text style={[styles.label, { color: theme.text }]}>Select Course *</Text>
            <ScrollView style={[styles.courseSelector, { backgroundColor: theme.inputBg }]}>
              {courses.map((c) => (
                <TouchableOpacity key={c.id} style={[styles.courseOpt, { borderBottomColor: theme.border }, reportCourseId === c.id && { backgroundColor: `${theme.primary}20` }]} onPress={() => setReportCourseId(c.id)}>
                  <Text style={{ color: reportCourseId === c.id ? theme.primary : theme.text }}>{c.course_title}</Text>
                  {reportCourseId === c.id && <Text style={{ color: theme.primary }}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={[styles.label, { color: theme.text }]}>Date</Text>
            <TouchableOpacity style={[styles.datePickerBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]} onPress={() => setShowDatePicker(true)}>
              <Text style={[styles.datePickerText, { color: theme.text }]}>{classDate.toDateString()}</Text>
              <Text style={styles.datePickerIcon}>📅</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker value={classDate} mode="date" display="spinner" onChange={(e, date) => { setShowDatePicker(Platform.OS === "ios"); if (date) setClassDate(date); }} maximumDate={new Date()} />
            )}
            <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
              <Text style={[styles.switchLabel, { color: theme.text }]}>📅 Class Was Held</Text>
              <Switch value={classHeld} onValueChange={setClassHeld} trackColor={{ true: `${theme.primary}80` }} thumbColor={classHeld ? theme.primary : theme.textMuted} />
            </View>
            {classHeld && (
              <View style={[styles.switchRow, { backgroundColor: theme.cardSecondary }]}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>✅ I Attended</Text>
                <Switch value={attended} onValueChange={setAttended} trackColor={{ true: `${theme.primary}80` }} thumbColor={attended ? theme.primary : theme.textMuted} />
              </View>
            )}
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: theme.cardSecondary }]} onPress={() => setShowAddReport(false)}><Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={handleAddReport}><Text style={styles.buttonText}>Add</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ============ ROOT APP ============
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState("login");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setUser(session?.user ?? null); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => { setUser(session?.user ?? null); });
    return () => subscription?.unsubscribe();
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <LoadingScreen />
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent user={user} screen={screen} setScreen={setScreen} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function LoadingScreen() {
  const { theme, isDark } = useTheme();
  return (
    <View style={[styles.container, { justifyContent: "center", alignItems: "center", backgroundColor: theme.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Text style={{ fontSize: 64 }}>📊</Text>
      <Text style={[styles.title, { color: theme.primary }]}>AttendanceTracker</Text>
      <ActivityIndicator color={theme.primary} size="large" style={{ marginTop: 20 }} />
    </View>
  );
}

function AppContent({ user, screen, setScreen }) {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      {user ? <MainApp user={user} onSignOut={() => supabase.auth.signOut()} /> : screen === "login" ? <LoginScreen onNavigate={setScreen} /> : <SignupScreen onNavigate={setScreen} />}
    </>
  );
}

// ============ STYLES ============
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 16 },
  authContent: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 60, alignItems: "center" },
  logo: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 32, fontWeight: "700", marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 40 },
  form: { width: "100%", borderRadius: 16, padding: 24, borderWidth: 1 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, marginBottom: 16 },
  button: { borderRadius: 12, paddingVertical: 16, alignItems: "center", justifyContent: "center", flex: 1, minHeight: 52 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  footer: { flexDirection: "row", marginTop: 32 },
  footerText: {},
  footerLink: { fontWeight: "700" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16 },
  welcomeText: { fontSize: 14 },
  userName: { fontSize: 24, fontWeight: "700" },
  logoutBtn: { padding: 8, borderRadius: 10 },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  statCard: { flex: 1, borderRadius: 12, padding: 16, alignItems: "center", borderWidth: 1 },
  statNum: { fontSize: 28, fontWeight: "700" },
  statLbl: { fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 16, marginTop: 8 },
  emptyCard: { borderRadius: 12, padding: 32, alignItems: "center", borderWidth: 1 },
  emptyText: { textAlign: "center" },
  card: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 16, fontWeight: "600", flex: 1 },
  cardSub: { fontSize: 13, marginTop: 4 },
  cardStats: { fontSize: 13, marginTop: 8 },
  pct: { fontWeight: "700", fontSize: 18 },
  progressBar: { height: 6, borderRadius: 3, marginTop: 12, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  tabBar: { flexDirection: "row", borderTopWidth: 1, paddingVertical: 8, paddingBottom: 28 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 8 },
  tabIcon: { fontSize: 24 },
  tabText: { fontSize: 12, marginTop: 4 },
  tabHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16 },
  tabTitle: { fontSize: 20, fontWeight: "700" },
  addBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  addBtnText: { color: "#fff", fontWeight: "700" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: 24 },
  modal: { borderRadius: 20, padding: 24, borderWidth: 1 },
  modalTitle: { fontSize: 20, fontWeight: "700", marginBottom: 20, textAlign: "center" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16, padding: 16, borderRadius: 12 },
  switchLabel: { fontSize: 14, fontWeight: "600" },
  modalBtns: { flexDirection: "row", gap: 12, marginTop: 16, alignItems: "stretch" },
  cancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 12, alignItems: "center", justifyContent: "center", minHeight: 52 },
  cancelText: { fontWeight: "600", fontSize: 16 },
  courseSelector: { maxHeight: 150, borderRadius: 12, marginBottom: 16 },
  courseOpt: { flexDirection: "row", justifyContent: "space-between", padding: 14, borderBottomWidth: 1 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  badgeGreen: { backgroundColor: "#10b981", borderWidth: 1, borderColor: "#059669" },
  badgeRed: { backgroundColor: "#ef4444", borderWidth: 1, borderColor: "#dc2626" },
  badgeText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  datePickerBtn: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16 },
  datePickerText: { fontSize: 16 },
  datePickerIcon: { fontSize: 20 },
  graphContainer: { borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1 },
  graphHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  graphTitle: { fontSize: 16, fontWeight: "600" },
  avgBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  graphEmpty: { borderRadius: 16, padding: 32, alignItems: "center", marginTop: 16, borderWidth: 1 },
  graphEmptyText: {},
  graphLegend: { flexDirection: "row", justifyContent: "center", gap: 24, marginTop: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12 },
  courseCardHoriz: { borderRadius: 16, padding: 16, marginRight: 12, width: 180, borderWidth: 1 },
  courseCardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  courseCardDept: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  courseCardPct: { fontSize: 20, fontWeight: "700" },
  courseCardTitle: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  courseCardStats: { fontSize: 12 },
  courseCardProgress: { height: 4, borderRadius: 2, marginTop: 12, overflow: "hidden" },
  courseCardProgressFill: { height: "100%", borderRadius: 2 },
  detailHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 8 },
  backBtnText: { fontSize: 16, fontWeight: "600" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  iconBtnText: { fontSize: 18 },
  addReportBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  addReportBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  detailContent: { flex: 1, paddingHorizontal: 16 },
  courseInfoCard: { borderRadius: 16, padding: 20, marginTop: 16, borderWidth: 1, alignItems: "center" },
  courseInitial: { width: 60, height: 60, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  courseInitialText: { fontSize: 28, fontWeight: "700" },
  detailTitle: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  detailDept: { fontSize: 14, marginTop: 4 },
  detailDesc: { fontSize: 14, marginTop: 12, textAlign: "center" },
  statsGrid4: { flexDirection: "row", gap: 10, marginTop: 16 },
  statCard4: { flex: 1, borderRadius: 12, padding: 12, alignItems: "center", borderWidth: 1 },
  statIcon4: { fontSize: 20, marginBottom: 4 },
  statNum4: { fontSize: 22, fontWeight: "700" },
  statLbl4: { fontSize: 10, marginTop: 2 },
  missableCard: { borderRadius: 16, padding: 20, marginTop: 16, borderWidth: 1 },
  missableHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  missableIcon: { fontSize: 32, marginRight: 12 },
  missableTitle: { fontSize: 16, fontWeight: "600" },
  missableSubtitle: { fontSize: 12 },
  missableContent: { flexDirection: "row", alignItems: "baseline", marginBottom: 8 },
  missableNumber: { fontSize: 48, fontWeight: "700" },
  missableLabel: { fontSize: 14, marginLeft: 8 },
  missableMessage: { fontSize: 14 },
  emptyHistory: { borderRadius: 12, padding: 24, alignItems: "center", marginTop: 8 },
  emptyHistoryText: {},
  historyCard: { borderRadius: 12, padding: 14, marginTop: 8 },
  historyDate: { fontWeight: "600", marginBottom: 8 },
  historyBadges: { flexDirection: "row", gap: 8 },
  historyBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  historyBadgeText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  gettingStartedCard: { borderRadius: 16, padding: 20, paddingBottom: 24, marginTop: 16, marginBottom: 24, borderWidth: 1 },
  gettingStartedHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  gettingStartedIcon: { fontSize: 24, marginRight: 8 },
  gettingStartedTitle: { fontSize: 18, fontWeight: "700" },
  tipsGrid: { flexDirection: "column", flexWrap: "wrap", gap: 12 },
  tipCard: { width: "100%", borderRadius: 12, padding: 16, borderWidth: 1, flexDirection: "row", alignItems: "flex-start" },
  tipNumber: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12, flexShrink: 0 },
  tipNumberText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  tipText: { fontSize: 13, flex: 1, lineHeight: 18 },
  ctaButton: { marginTop: 24, width: "100%", paddingVertical: 16, paddingHorizontal: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3.84, elevation: 5 },
  ctaButtonText: { color: "#ffffff", fontSize: 16, fontWeight: "bold" },
});
