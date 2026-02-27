import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ThemeContext = createContext();

export const colors = {
  dark: {
    background: "#0a0f1a",
    card: "#111827",
    cardSecondary: "#1f2937",
    primary: "#10b981",
    primaryLight: "#34d399",
    text: "#ffffff",
    textSecondary: "#9ca3af",
    textMuted: "#6b7280",
    border: "#374151",
    danger: "#ef4444",
    warning: "#f59e0b",
    success: "#10b981",
    inputBg: "#1f2937",
    inputText: "#ffffff",
    inputPlaceholder: "#6b7280",
  },
  light: {
    background: "#f3f4f6",
    card: "#ffffff",
    cardSecondary: "#f9fafb",
    primary: "#059669",
    primaryLight: "#10b981",
    text: "#111827",
    textSecondary: "#4b5563",
    textMuted: "#6b7280",
    border: "#e5e7eb",
    danger: "#dc2626",
    warning: "#d97706",
    success: "#059669",
    inputBg: "#ffffff",
    inputText: "#111827",
    inputPlaceholder: "#9ca3af",
  },
};

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem("theme");
      if (savedTheme !== null) {
        setIsDark(savedTheme === "dark");
      }
    } catch (error) {
      console.error("Error loading theme:", error);
    }
  };

  const toggleTheme = async () => {
    try {
      const newTheme = !isDark;
      setIsDark(newTheme);
      await AsyncStorage.setItem("theme", newTheme ? "dark" : "light");
    } catch (error) {
      console.error("Error saving theme:", error);
    }
  };

  const theme = isDark ? colors.dark : colors.light;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, theme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
