import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import TabNavigator from "./TabNavigator";
import CourseDetailScreen from "../screens/CourseDetailScreen";
import AddCourseScreen from "../screens/AddCourseScreen";
import AddReportScreen from "../screens/AddReportScreen";

const Stack = createNativeStackNavigator();

export default function MainNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
      <Stack.Screen name="AddCourse" component={AddCourseScreen} />
      <Stack.Screen name="AddReport" component={AddReportScreen} />
    </Stack.Navigator>
  );
}
