import ContainerPage from "@/components/ui/container-page";
import { LoadingView } from "@/components/ui/loading";
import { VotingBanner } from "@/components/voting/voting-banner";
import { useVotingContests } from "@/hooks/useVoting";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { router } from "expo-router";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

export default function VotingScreen() {
  const { data, isLoading, isError, refetch, isRefetching } =
    useVotingContests();

  if (isLoading) return <LoadingView />;

  return (
    <ContainerPage
      titleHeader="Votes"
      titleContent="Rayakan kreativitas setiap club"
    >
      <ScrollView
        alwaysBounceVertical
        contentContainerClassName="pb-24"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor="#6F3FA0"
            colors={["#6F3FA0"]}
          />
        }
      >
        {isError ? (
          <Pressable
            onPress={() => void refetch()}
            className="rounded-3xl bg-purple-50 p-6"
          >
            <Text className="text-center text-purple-800">
              Kontes gagal dimuat. Ketuk untuk mencoba lagi.
            </Text>
          </Pressable>
        ) : !data?.contests.length ? (
          <View className="items-center rounded-3xl bg-purple-50 p-8">
            <Ionicons name="trophy-outline" size={40} color="#6F3FA0" />
            <Text className="mt-4 font-bold text-purple-900">
              Belum ada kontes voting
            </Text>
            <Text className="mt-2 text-center text-slate-500">
              Nantikan kontes berikutnya dari Curves.
            </Text>
          </View>
        ) : (
          data.contests.map((contest) => (
            <Pressable
              key={contest.id}
              onPress={() =>
                router.push({
                  pathname: "/voting/detail",
                  params: { id: contest.id },
                })
              }
              className="mb-4 rounded-3xl border border-purple-100 bg-purple-50 p-5"
            >
              {contest.banner_path ? (
                <VotingBanner contest={contest} />
              ) : (
                <Ionicons name="trophy" size={32} color="#B78D36" />
              )}
              <Text className="mt-4 text-2xl font-bold text-[#6F3FA0]">
                {contest.title}
              </Text>
              <Text
                numberOfLines={3}
                className="mt-3 text-sm leading-6 text-slate-600"
              >
                {contest.description}
              </Text>
              <Text className="mt-3 text-xs text-slate-500">
                {contest.status === "scheduled"
                  ? `Mulai ${dayjs(contest.starts_at).format("DD MMM YYYY HH:mm")} • `
                  : ""}
                {contest.photos.length} peserta • Hingga{" "}
                {dayjs(contest.ends_at).format("DD MMM YYYY HH:mm")}
              </Text>
              <View className="mt-4 flex-row items-center justify-between">
                <Text className="font-bold text-purple-800">
                  {contest.voted_photo_id
                    ? "Suara sudah tercatat"
                    : contest.status === "active"
                      ? "Pilih foto favoritmu"
                      : contest.status === "scheduled"
                        ? "Segera dimulai"
                        : "Voting berakhir"}
                </Text>
                <Ionicons name="arrow-forward" size={22} color="#6F3FA0" />
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </ContainerPage>
  );
}
