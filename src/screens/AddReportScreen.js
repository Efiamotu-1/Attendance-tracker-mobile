import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Switch,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "../context/ThemeContext";
import { getCourses } from "../services/apiCourses";
import { addReport } from "../services/apiReports";

import { useRouter, useLocalSearchParams } from 'expo-router';

export default function AddReportScreen() {
  const router = useRouter();
  const { defaultCourseId } = useLocalSearchParams();
  const { defaultCourseId } = route.params || {};
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [selectedCourse, setSelectedCourse] = useState(defaultCourseId || "");
  const [classDate, setClassDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [classHeld, setClassHeld] = useState(true);
  const [classAttended, setClassAttended] = useState(true);
  const [showCoursePicker, setShowCoursePicker] = useState(false);

  const { data: courses = [], isLoading: coursesLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: getCourses,
  });

  const mutation = useMutation({
    mutationFn: addReport,
    onSuccess: () => {
      queryClient.invalidateQueries(["reports"]);
      queryClient.invalidateQueries(["courses"]);
      queryClient.invalidateQueries(["courseAttendance"]);
      Alert.alert("Success", "Attendance report added successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert("Error", error.message);
    },
  });

  const handleSubmit = () => {
    if (!selectedCourse) {
      Alert.alert("Error", "Please select a course");
      return;
    }

    mutation.mutate({
      courseId: selectedCourse,
      classDate: classDate.toISOString().split("T")[0],
      held: classHeld,
      attended: classHeld ? classAttended : false,
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const selectedCourseName =
    courses.find((c) => c.id === selectedCourse)?.course_title ||
    "Select a course";

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={[styles.backText, { color: theme.primary }]}>
            ← Cancel
          </Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Add Report
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.formCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          {/* Course Selector */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.text }]}>Course *</Text>
            <TouchableOpacity
              style={[
                styles.selector,
                {
                  backgroundColor: theme.inputBg,
                  borderColor: theme.border,
                  opacity: defaultCourseId ? 0.7 : 1,
                },
              ]}
              onPress={() => !defaultCourseId && setShowCoursePicker(true)}
              disabled={!!defaultCourseId}
            >
              <Text
                style={[
                  styles.selectorText,
                  {
                    color: selectedCourse
                      ? theme.inputText
                      : theme.inputPlaceholder,
                  },
                ]}
                numberOfLines={1}
              >
                {selectedCourseName}
              </Text>
              {!defaultCourseId && (
                <Text style={[styles.selectorArrow, { color: theme.textMuted }]}>
                  ▼
                </Text>
              )}
            </TouchableOpacity>
            {defaultCourseId && (
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                Course pre-selected from course detail page
              </Text>
            )}
          </View>

          {/* Course Picker Modal */}
          {showCoursePicker && (
            <View
              style={[
                styles.pickerModal,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text style={[styles.pickerTitle, { color: theme.text }]}>
                  Select Course
                </Text>
                <TouchableOpacity onPress={() => setShowCoursePicker(false)}>
                  <Text style={[styles.pickerClose, { color: theme.primary }]}>
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.pickerList}>
                {coursesLoading ? (
                  <ActivityIndicator color={theme.primary} />
                ) : courses.length === 0 ? (
                  <Text
                    style={[styles.pickerEmpty, { color: theme.textMuted }]}
                  >
                    No courses available. Add a course first.
                  </Text>
                ) : (
                  courses.map((course) => (
                    <TouchableOpacity
                      key={course.id}
                      style={[
                        styles.pickerItem,
                        {
                          backgroundColor:
                            selectedCourse === course.id
                              ? `${theme.primary}20`
                              : "transparent",
                        },
                      ]}
                      onPress={() => {
                        setSelectedCourse(course.id);
                        setShowCoursePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemText,
                          {
                            color:
                              selectedCourse === course.id
                                ? theme.primary
                                : theme.text,
                          },
                        ]}
                      >
                        {course.course_title}
                      </Text>
                      {selectedCourse === course.id && (
                        <Text style={{ color: theme.primary }}>✓</Text>
                      )}
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          )}

          {/* Date Selector */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.text }]}>
              Class Date *
            </Text>
            <TouchableOpacity
              style={[
                styles.selector,
                { backgroundColor: theme.inputBg, borderColor: theme.border },
              ]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.selectorText, { color: theme.inputText }]}>
                {formatDate(classDate)}
              </Text>
              <Text style={[styles.selectorArrow, { color: theme.textMuted }]}>
                📅
              </Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={classDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === "ios");
                if (selectedDate) {
                  setClassDate(selectedDate);
                }
              }}
              maximumDate={new Date()}
            />
          )}

          {/* Class Held Toggle */}
          <View style={styles.toggleGroup}>
            <View style={styles.toggleInfo}>
              <Text style={[styles.label, { color: theme.text }]}>
                📅 Class Was Held
              </Text>
              <Text style={[styles.toggleHint, { color: theme.textMuted }]}>
                Was the class conducted on this date?
              </Text>
            </View>
            <Switch
              value={classHeld}
              onValueChange={setClassHeld}
              trackColor={{ false: theme.border, true: `${theme.primary}80` }}
              thumbColor={classHeld ? theme.primary : theme.textMuted}
            />
          </View>

          {/* Class Attended Toggle */}
          {classHeld && (
            <View style={styles.toggleGroup}>
              <View style={styles.toggleInfo}>
                <Text style={[styles.label, { color: theme.text }]}>
                  ✅ I Attended
                </Text>
                <Text style={[styles.toggleHint, { color: theme.textMuted }]}>
                  Did you attend this class?
                </Text>
              </View>
              <Switch
                value={classAttended}
                onValueChange={setClassAttended}
                trackColor={{ false: theme.border, true: `${theme.primary}80` }}
                thumbColor={classAttended ? theme.primary : theme.textMuted}
              />
            </View>
          )}

          {/* Summary */}
          <View
            style={[
              styles.summary,
              { backgroundColor: theme.cardSecondary, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.summaryTitle, { color: theme.text }]}>
              Summary
            </Text>
            <Text style={[styles.summaryText, { color: theme.textSecondary }]}>
              {classHeld
                ? classAttended
                  ? "✅ You attended this class"
                  : "❌ You missed this class"
                : "📭 Class was not held on this date"}
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: theme.primary },
              mutation.isPending && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Add Report</Text>
            )}
          </TouchableOpacity>
        </View>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  placeholder: {
    width: 80,
  },
  scrollContent: {
    padding: 16,
  },
  formCard: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  selector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectorText: {
    fontSize: 16,
    flex: 1,
  },
  selectorArrow: {
    fontSize: 12,
    marginLeft: 8,
  },
  hint: {
    fontSize: 12,
    marginTop: 6,
  },
  pickerModal: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    maxHeight: 300,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  pickerClose: {
    fontSize: 16,
    fontWeight: "600",
  },
  pickerList: {
    maxHeight: 200,
  },
  pickerEmpty: {
    padding: 16,
    textAlign: "center",
  },
  pickerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  pickerItemText: {
    fontSize: 16,
  },
  toggleGroup: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingVertical: 8,
  },
  toggleInfo: {
    flex: 1,
    marginRight: 16,
  },
  toggleHint: {
    fontSize: 12,
    marginTop: 4,
  },
  summary: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
