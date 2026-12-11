import { useVotingContests } from "@/hooks/useVoting";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

export function HomeVotingCard() {
  const { data, isError, refetch } = useVotingContests();
  const [now, setNow] = useState(() => Date.now());

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      void refetch();
    }, [refetch]),
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const contests = (data?.contests ?? []).filter(
    (contest) =>
      (contest.status === "active" || contest.status === "scheduled") &&
      dayjs(contest.ends_at).valueOf() > now,
  );

  if (isError || contests.length === 0) return null;

  return (
    <View
      style={{
        position: "absolute",
        right: 20,
        bottom: 112,
        zIndex: 20,
        alignItems: "center",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Buka daftar voting. ${contests.length} kontes berlangsung dan terjadwal`}
        onPress={() => router.push("/voting")}
        className="h-16 w-16 items-center justify-center rounded-full border-4 border-purple-200 bg-[#6F3FA0]"
        style={({ pressed }) => ({
          opacity: pressed ? 0.8 : 1,
          shadowColor: "#351744",
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
        })}
      >
        <Ionicons name="trophy-outline" size={26} color="#FFFFFF" />
        <Text className="mt-0.5 text-[9px] font-bold text-white">Votes</Text>
        <View className="absolute -right-1 -top-1 min-w-5 items-center rounded-full border-2 border-white bg-pink-500 px-1">
          <Text className="text-xs font-bold text-white">
            {contests.length}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
