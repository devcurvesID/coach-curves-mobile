import ContainerPage from "@/components/ui/container-page";
import { LoadingView } from "@/components/ui/loading";
import { VotingBanner } from "@/components/voting/voting-banner";
import { VotingPhoto } from "@/components/voting/voting-photo";
import { useSubmitVote, useVotingContests } from "@/hooks/useVoting";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

export default function VotingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, refetch, isRefetching } =
    useVotingContests();
  const { mutateAsync: submitVote, isPending } = useSubmitVote();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clubId, setClubId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedSchedule, setDismissedSchedule] = useState<string | null>(
    null,
  );

  const contest = data?.contests.find((item) => item.id === id);
  const scheduleKey = contest ? `${contest.id}:${contest.starts_at}` : null;
  const showScheduleNotice = Boolean(
    contest?.status === "scheduled" && dismissedSchedule !== scheduleKey,
  );
  const clubs = data?.voter.clubs ?? [];
  const selectedClubId = clubId ?? clubs[0]?.id;
  const choiceId = contest?.voted_photo_id ?? selectedId;
  const selectedPhoto = contest?.photos.find((photo) => photo.id === choiceId);
  const canVote = Boolean(
    contest?.status === "active" &&
    contest.can_vote &&
    !contest.voted_photo_id &&
    !dayjs().isBefore(dayjs(contest.starts_at)) &&
    dayjs().isBefore(dayjs(contest.ends_at)),
  );

  const sendVote = async (): Promise<void> => {
    if (!contest || !selectedPhoto || !selectedClubId || isPending || !canVote)
      return;

    setError(null);
    try {
      await submitVote({
        contestId: contest.id,
        photoId: selectedPhoto.id,
        clubId: selectedClubId,
      });
      setConfirming(false);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Suara gagal dikirim. Silakan coba lagi.",
      );
    }
  };

  if (isLoading) return <LoadingView />;

  return (
    <ContainerPage
      titleHeader="Voting"
      titleContent={contest?.title ?? "Kontes foto Curves"}
    >
      {isError || !contest ? (
        <Pressable
          onPress={() => void refetch()}
          className="rounded-3xl bg-purple-50 p-6"
        >
          <Text className="text-center text-purple-800">
            {isError
              ? "Kontes gagal dimuat. Ketuk untuk mencoba lagi."
              : "Kontes tidak tersedia."}
          </Text>
        </Pressable>
      ) : (
        <>
          <ScrollView
            alwaysBounceVertical
            contentContainerClassName="pb-8"
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor="#6F3FA0"
                colors={["#6F3FA0"]}
              />
            }
          >
            {contest.banner_path ? (
              <View className="mb-4">
                <VotingBanner contest={contest} />
              </View>
            ) : null}

            <View className="rounded-3xl bg-[#351744] p-6">
              <Text className="text-xs font-bold uppercase tracking-widest text-amber-200">
                Kontes Curves
              </Text>
              <Text className="mt-3 text-3xl font-bold text-white">
                {contest.title}
              </Text>
              <Text className="mt-4 text-sm text-white/80">
                Rayakan kreativitas setiap club.
              </Text>
              <Text className="mt-3 text-xs text-white/70">
                {dayjs(contest.starts_at).format("DD MMM YYYY")} –{" "}
                {dayjs(contest.ends_at).format("DD MMM YYYY HH:mm")}
              </Text>
            </View>

            <Text className="mt-5 text-lg font-bold text-slate-900">
              Halo, Ladies!
            </Text>
            <Text className="mt-2 text-sm leading-6 text-slate-600">
              {contest.description}
            </Text>

            <View className="mt-4 rounded-2xl bg-purple-50 p-4">
              <Text className="font-bold text-purple-900">
                {data?.voter.name}
              </Text>
              <Text className="mt-1 text-xs text-slate-500">Asal club</Text>
              {clubs.map((club) => (
                <Pressable
                  key={club.id}
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked: selectedClubId === club.id,
                    disabled: !canVote,
                  }}
                  disabled={!canVote || isPending}
                  onPress={() => setClubId(club.id)}
                  className="mt-2 flex-row items-center"
                >
                  <Ionicons
                    name={
                      selectedClubId === club.id
                        ? "radio-button-on"
                        : "radio-button-off"
                    }
                    size={19}
                    color="#6F3FA0"
                  />
                  <Text className="ml-2 flex-1 text-sm text-purple-900">
                    {club.name}
                  </Text>
                </Pressable>
              ))}
              {clubs.length === 0 ? (
                <Text className="mt-2 text-sm text-slate-500">
                  Club belum terdaftar pada akun. Hubungi administrator.
                </Text>
              ) : null}
            </View>

            {contest.voted_photo_id ||
            (!canVote && contest.status !== "scheduled") ? (
              <View
                className={`mt-4 rounded-2xl p-4 ${
                  contest.voted_photo_id ? "bg-emerald-50" : "bg-amber-50"
                }`}
              >
                <Text className="font-bold text-slate-800">
                  {contest.voted_photo_id
                    ? "✓ Suaramu sudah tercatat!"
                    : contest.status === "ended" ||
                        !dayjs().isBefore(dayjs(contest.ends_at))
                      ? "Voting telah berakhir"
                      : "Voting belum tersedia untuk akun Anda"}
                </Text>
                {contest.voted_photo_id ? (
                  <Text className="mt-1 text-sm text-emerald-700">
                    Pilihanmu · {selectedPhoto?.label ?? "Foto pilihan Anda"}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View className="mb-2 mt-6 flex-row items-center justify-between">
              <Text className="flex-1 text-lg font-bold text-slate-900">
                Pilih foto favoritmu
              </Text>
              <Text className="text-xs font-semibold text-purple-800">
                {contest.photos.length} peserta
              </Text>
            </View>
            <Text className="mb-4 text-xs leading-5 text-slate-500">
              Ketuk foto untuk memperbesar. Gunakan tombol Pilih foto untuk
              menentukan satu pilihan.
            </Text>

            {contest.photos.length === 0 ? (
              <Text className="py-8 text-center text-slate-500">
                Belum ada foto peserta.
              </Text>
            ) : null}

            <View className="flex-row flex-wrap justify-between">
              {contest.photos.map((photo) => {
                const selected = choiceId === photo.id;
                return (
                  <View
                    key={photo.id}
                    style={{ width: "48%", marginBottom: 16 }}
                  >
                    <View
                      className={`overflow-hidden rounded-2xl border bg-white ${
                        selected ? "border-purple-700" : "border-purple-100"
                      }`}
                    >
                      <VotingPhoto photo={photo} />
                      <View className="p-3">
                        <Text className="text-sm font-bold text-slate-800">
                          {photo.label}
                        </Text>
                        <Text className="mt-1 text-xs text-purple-600">
                          Lihat foto
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{
                        selected,
                        disabled: !canVote || isPending,
                      }}
                      disabled={!canVote || isPending}
                      onPress={() => {
                        setSelectedId(photo.id);
                        setError(null);
                      }}
                      className={`mt-2 rounded-xl px-2 py-3 ${
                        selected ? "bg-[#6F3FA0]" : "bg-purple-50"
                      }`}
                    >
                      <Text
                        className={`text-center text-xs font-bold ${
                          selected ? "text-white" : "text-purple-800"
                        }`}
                      >
                        {selected ? "✓ Dipilih" : "Pilih foto"}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View className="border-t border-purple-100 bg-white pb-8 pt-3">
            <Text className="mb-2 text-xs text-slate-500">
              {selectedPhoto
                ? `Pilihanmu · ${selectedPhoto.label}`
                : "Pilih satu foto favoritmu"}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={!canVote || !selectedPhoto || !selectedClubId}
              onPress={() => {
                setError(null);
                setConfirming(true);
              }}
              className={`rounded-2xl py-4 ${
                canVote && selectedPhoto && selectedClubId
                  ? "bg-[#6F3FA0]"
                  : "bg-purple-100"
              }`}
            >
              <Text
                className={`text-center font-bold ${
                  canVote && selectedPhoto && selectedClubId
                    ? "text-white"
                    : "text-purple-400"
                }`}
              >
                {contest.voted_photo_id
                  ? "Suara terkirim"
                  : contest.status === "scheduled"
                    ? "Voting belum dimulai"
                    : "Lanjutkan"}
              </Text>
            </Pressable>
          </View>

          <Modal
            visible={showScheduleNotice}
            transparent
            animationType="fade"
            onRequestClose={() => setDismissedSchedule(scheduleKey)}
          >
            <View className="flex-1 items-center justify-center bg-black/60 px-6">
              <View className="w-full max-w-lg items-center rounded-3xl bg-white p-6">
                <View className="h-20 w-20 items-center justify-center rounded-full bg-purple-50">
                  <Ionicons name="calendar-outline" size={38} color="#6F3FA0" />
                </View>
                <Text className="mt-5 text-center text-xl font-bold text-purple-950">
                  Voting Belum Dimulai
                </Text>
                <Text className="mt-2 text-center text-sm leading-6 text-slate-500">
                  Kamu sudah bisa melihat foto peserta. Pemilihan dan pengiriman
                  suara tersedia setelah jadwal voting dimulai.
                </Text>
                <View className="mt-5 w-full rounded-2xl bg-purple-50 p-4">
                  <Text className="text-center text-xs font-semibold text-purple-600">
                    Voting dibuka pada
                  </Text>
                  <Text className="mt-2 text-center text-base font-bold text-[#6F3FA0]">
                    {dayjs(contest.starts_at).format("DD MMM YYYY, HH:mm")}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDismissedSchedule(scheduleKey)}
                  className="mt-6 w-full rounded-2xl bg-[#6F3FA0] py-4"
                >
                  <Text className="text-center font-bold text-white">
                    Lihat Foto Peserta
                  </Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          <Modal
            visible={confirming}
            transparent
            animationType="fade"
            onRequestClose={() => {
              if (!isPending) setConfirming(false);
            }}
          >
            <View className="flex-1 justify-center bg-black/60 px-6">
              <View className="w-full max-w-lg self-center rounded-3xl bg-white p-5">
                {selectedPhoto ? (
                  <VotingPhoto
                    key={selectedPhoto.id}
                    photo={selectedPhoto}
                    previewHeight={220}
                  />
                ) : null}
                <Text className="mt-4 text-xl font-bold text-purple-950">
                  Konfirmasi pilihanmu
                </Text>
                <Text className="mt-2 text-sm leading-6 text-slate-600">
                  Kamu memilih {selectedPhoto?.label}. Pilihan terkunci setelah
                  dikirim.
                </Text>
                {error ? (
                  <Text
                    accessibilityRole="alert"
                    className="mt-3 text-sm text-red-600"
                  >
                    {error}
                  </Text>
                ) : null}
                <View className="mt-5 flex-row gap-3">
                  <Pressable
                    accessibilityRole="button"
                    disabled={isPending}
                    onPress={() => setConfirming(false)}
                    className="flex-1 rounded-2xl bg-purple-50 py-4"
                  >
                    <Text className="text-center font-bold text-purple-900">
                      Kembali
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isPending || !canVote}
                    onPress={() => void sendVote()}
                    className="flex-1 flex-row items-center justify-center rounded-2xl bg-[#6F3FA0] py-4"
                  >
                    {isPending ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : null}
                    <Text className="ml-2 font-bold text-white">
                      {isPending ? "Mengirim..." : "Kirim suara"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>
        </>
      )}
    </ContainerPage>
  );
}
