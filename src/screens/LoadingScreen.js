import React from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";

export default function LoadingScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>📊</Text>
        <Text style={styles.title}>AttendanceTracker</Text>
        <ActivityIndicator size="large" color="#10b981" style={styles.spinner} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0a0f1a",
  },
  content: {
    alignItems: "center",
  },
  logo: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 32,
    color: "#ffffff",
  },
  spinner: {
    marginTop: 16,
  },
});
