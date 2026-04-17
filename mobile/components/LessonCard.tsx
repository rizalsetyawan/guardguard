import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useColorScheme,
  Animated,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Colors } from "../constants/Colors";
import type { Lesson } from "../stores/gamification";

interface LessonCardProps {
  lesson: Lesson;
  onComplete: (lessonId: string, skor: number) => void;
}

export function LessonCard({ lesson, onComplete }: LessonCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [phase, setPhase] = useState<"learn" | "quiz" | "result">("learn");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  function handleAnswer(answerIdx: number) {
    if (selectedAnswer !== null) return;

    setSelectedAnswer(answerIdx);
    const correct = answerIdx === lesson.quiz_answer;
    setIsCorrect(correct);
    setPhase("result");

    Haptics.notificationAsync(
      correct
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    );

    if (correct) {
      setTimeout(() => {
        onComplete(lesson.id, 100);
      }, 1500);
    }
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      {/* Visual header */}
      <View
        style={[
          styles.visual,
          { backgroundColor: Colors.brand.navyLight },
        ]}
      >
        <Text style={styles.visualEmoji}>{lesson.emoji}</Text>
        <Text style={styles.visualTitle}>{lesson.judul}</Text>
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsText}>+{lesson.poin} pts</Text>
        </View>
        {lesson.completed && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedText}>✅ Selesai</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        {/* Hook */}
        <Text style={[styles.hook, { color: theme.text }]}>
          "{lesson.hook}"
        </Text>

        {/* Facts */}
        <View style={styles.factsContainer}>
          {lesson.fakta.map((fact, i) => (
            <View key={i} style={styles.factRow}>
              <View
                style={[
                  styles.factNumber,
                  { backgroundColor: Colors.ui.accent + "20" },
                ]}
              >
                <Text
                  style={[styles.factNumberText, { color: Colors.ui.accent }]}
                >
                  {i + 1}
                </Text>
              </View>
              <Text style={[styles.factText, { color: theme.text }]}>
                {fact}
              </Text>
            </View>
          ))}
        </View>

        {/* Quiz Section */}
        {!lesson.completed && (
          <View
            style={[
              styles.quizContainer,
              {
                backgroundColor: isDark
                  ? Colors.brand.navySurface
                  : Colors.ui.gray100,
              },
            ]}
          >
            <Text style={[styles.quizLabel, { color: theme.textMuted }]}>
              🧠 MINI QUIZ
            </Text>
            <Text style={[styles.quizQuestion, { color: theme.text }]}>
              {lesson.quiz_question}
            </Text>

            <View style={styles.optionsContainer}>
              {lesson.quiz_options.map((option, i) => {
                let optionStyle = {};
                let textColor = theme.text;

                if (selectedAnswer !== null) {
                  if (i === lesson.quiz_answer) {
                    optionStyle = {
                      backgroundColor: Colors.verdict.aman,
                      borderColor: Colors.verdict.aman,
                    };
                    textColor = "#FFFFFF";
                  } else if (i === selectedAnswer && !isCorrect) {
                    optionStyle = {
                      backgroundColor: Colors.verdict.hoax,
                      borderColor: Colors.verdict.hoax,
                    };
                    textColor = "#FFFFFF";
                  }
                }

                return (
                  <Pressable
                    key={i}
                    style={[
                      styles.optionBtn,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.surface,
                      },
                      optionStyle,
                    ]}
                    onPress={() => handleAnswer(i)}
                    disabled={selectedAnswer !== null}
                    accessibilityLabel={`Pilihan ${String.fromCharCode(65 + i)}: ${option}`}
                  >
                    <Text style={[styles.optionLetter, { color: Colors.ui.accent }]}>
                      {String.fromCharCode(65 + i)}.
                    </Text>
                    <Text style={[styles.optionText, { color: textColor }]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Quiz result */}
            {phase === "result" && (
              <View
                style={[
                  styles.resultBox,
                  {
                    backgroundColor: isCorrect
                      ? Colors.verdict.aman + "20"
                      : Colors.verdict.hoax + "20",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resultText,
                    {
                      color: isCorrect
                        ? Colors.verdict.aman
                        : Colors.verdict.hoax,
                    },
                  ]}
                >
                  {isCorrect
                    ? `🎉 Bener! +${lesson.poin} Guard Points`
                    : "❌ Kurang tepat. Coba ingat fakta di atas ya!"}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 16,
  },
  visual: {
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  visualEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  visualTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  pointsBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: Colors.ui.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pointsText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  completedBadge: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: Colors.verdict.aman,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  completedText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  body: {
    padding: 16,
    gap: 16,
  },
  hook: {
    fontSize: 15,
    fontWeight: "600",
    fontStyle: "italic",
    lineHeight: 22,
    textAlign: "center",
  },
  factsContainer: {
    gap: 10,
  },
  factRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  factNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  factNumberText: {
    fontSize: 12,
    fontWeight: "800",
  },
  factText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  quizContainer: {
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  quizLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  quizQuestion: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  optionsContainer: {
    gap: 8,
  },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    minHeight: 44,
  },
  optionLetter: {
    fontSize: 14,
    fontWeight: "800",
    width: 20,
  },
  optionText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  resultText: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
});
