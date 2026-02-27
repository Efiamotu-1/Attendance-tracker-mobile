import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function ClassesMissableCard({ course }) {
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
    <View style={[styles.missableCard, status === "danger" && styles.missableCardDanger]}>
      <View style={styles.missableHeader}>
        <Text style={styles.missableIcon}>🎯</Text>
        <View>
          <Text style={styles.missableTitle}>Classes I Can Miss</Text>
          <Text style={styles.missableSubtitle}>While staying ≥70%</Text>
        </View>
      </View>
      <View style={styles.missableContent}>
        <Text style={[styles.missableNumber, status === "danger" ? styles.dangerText : styles.safeText]}>
          {status === "danger" ? classesNeeded : canMiss}
        </Text>
        <Text style={styles.missableLabel}>{status === "danger" ? "classes to attend" : "classes can miss"}</Text>
      </View>
      <Text style={[styles.missableMessage, status === "danger" && styles.dangerText]}>{message}</Text>
      {status === "danger" && (
        <View style={styles.warningBadge}>
          <Text style={styles.warningText}>⚠️ Below 70% - Action needed!</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  missableCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#374151",
    marginTop: 12,
  },
  missableCardDanger: {
    borderColor: "#ef4444",
    backgroundColor: "#111827",
  },
  missableHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  missableIcon: {
    fontSize: 28,
  },
  missableTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  missableSubtitle: {
    color: "#6b7280",
    fontSize: 12,
  },
  missableContent: {
    alignItems: "center",
    paddingVertical: 12,
  },
  missableNumber: {
    fontSize: 48,
    fontWeight: "800",
  },
  missableLabel: {
    color: "#9ca3af",
    fontSize: 14,
    marginTop: 4,
  },
  missableMessage: {
    color: "#9ca3af",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
  },
  safeText: {
    color: "#10b981",
  },
  dangerText: {
    color: "#ef4444",
  },
  warningBadge: {
    backgroundColor: "#ef444420",
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    alignItems: "center",
  },
  warningText: {
    color: "#ef4444",
    fontSize: 12,
    fontWeight: "600",
  },
});
