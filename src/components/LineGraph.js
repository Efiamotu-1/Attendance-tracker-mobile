import React, { useMemo } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import Svg, { Line, Path, Circle, Text as SvgText, G, Defs, LinearGradient, Stop } from "react-native-svg";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function LineGraph({ courses }) {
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
      <View style={styles.graphEmpty}>
        <Text style={styles.graphEmptyText}>Add courses to see attendance chart</Text>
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

  // Generate smooth curve path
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

  // Generate area path (for gradient fill)
  const generateAreaPath = () => {
    const linePath = generatePath();
    if (!linePath || points.length === 0) return "";
    const bottomY = padding.top + chartHeight;
    return `${linePath} L ${points[points.length - 1].x},${bottomY} L ${points[0].x},${bottomY} Z`;
  };

  const linePath = generatePath();
  const areaPath = generateAreaPath();
  const lineColor = "#10b981";

  return (
    <View style={styles.graphContainer}>
      <View style={styles.graphHeader}>
        <Text style={styles.graphTitle}>📈 Course Attendance</Text>
        <View style={[styles.avgBadge, avgAttendance >= 70 ? styles.avgBadgeGreen : styles.avgBadgeRed]}>
          <Text style={[styles.avgBadgeText, { color: avgAttendance >= 70 ? "#10b981" : "#ef4444" }]}>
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

        {/* Horizontal grid lines */}
        {yLabels.map((label) => {
          const y = padding.top + chartHeight - (label / 100) * chartHeight;
          return (
            <G key={label}>
              <Line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#374151" strokeWidth="1" />
              <SvgText x={padding.left - 10} y={y + 4} fill="#6b7280" fontSize="11" textAnchor="end" fontWeight="500">
                {label}
              </SvgText>
            </G>
          );
        })}

        {/* 70% threshold line (dashed) */}
        <Line
          x1={padding.left}
          y1={padding.top + chartHeight - 0.70 * chartHeight}
          x2={width - padding.right}
          y2={padding.top + chartHeight - 0.70 * chartHeight}
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeDasharray="6,4"
          opacity={0.7}
        />

        {/* Area fill */}
        <Path d={areaPath} fill="url(#areaGradient)" />

        {/* Main line */}
        <Path d={linePath} fill="none" stroke={lineColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data points with glow effect */}
        {points.map((point, i) => (
          <G key={i}>
            <Circle cx={point.x} cy={point.y} r="8" fill={point.value >= 70 ? "#10b981" : "#ef4444"} opacity={0.2} />
            <Circle cx={point.x} cy={point.y} r="5" fill={point.value >= 70 ? "#10b981" : "#ef4444"} stroke="#0a0f1a" strokeWidth="2" />
          </G>
        ))}

        {/* X-axis labels */}
        {points.map((point, i) => {
          const maxLen = data.length > 4 ? 6 : 10;
          const label = point.label.length > maxLen ? point.label.substring(0, maxLen) + ".." : point.label;
          return (
            <SvgText key={i} x={point.x} y={height - 10} fill="#9ca3af" fontSize="10" textAnchor="middle">
              {label}
            </SvgText>
          );
        })}
      </Svg>

      <View style={styles.graphLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#10b981" }]} />
          <Text style={styles.legendText}>≥70% Safe</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#ef4444" }]} />
          <Text style={styles.legendText}>{"<70% At Risk"}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#ef4444", opacity: 0.5 }]} />
          <Text style={styles.legendText}>70% Line</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  graphContainer: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#374151",
  },
  graphHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  graphTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  avgBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  avgBadgeGreen: {
    backgroundColor: "#10b98120",
  },
  avgBadgeRed: {
    backgroundColor: "#ef444420",
  },
  avgBadgeText: {
    fontSize: 13,
    fontWeight: "600",
  },
  graphEmpty: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 40,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#374151",
    alignItems: "center",
  },
  graphEmptyText: {
    color: "#6b7280",
    fontSize: 14,
  },
  graphLegend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: "#9ca3af",
    fontSize: 11,
  },
});
