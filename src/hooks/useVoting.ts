import { useAuth } from "@/context/auth";
import { api } from "@/lib/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export interface VotingPhoto {
  id: string;
  label: string;
  image_path: string;
}

export interface VotingContest {
  id: string;
  title: string;
  description: string;
  banner_path?: string | null;
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "active" | "ended";
  can_vote: boolean;
  photos: VotingPhoto[];
  voted_photo_id: string | null;
}

export interface VotingData {
  voter: { name: string; clubs: { id: string; name: string }[] };
  contests: VotingContest[];
}

export const useVotingContests = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["voting-contests", user?._id],
    enabled: Boolean(user?._id),
    queryFn: async ({ signal }) => {
      const { data } = await api.get<VotingData>("/voting/contests", {
        signal,
        params: { status: "active" },
      });
      return data;
    },
  });
};

export const useSubmitVote = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contestId,
      photoId,
      clubId,
    }: {
      contestId: string;
      photoId: string;
      clubId: string;
    }) => {
      const { data } = await api.post<{ voted_photo_id: string }>(
        `/voting/contests/${encodeURIComponent(contestId)}/ballot`,
        { photo_id: photoId, club_id: clubId },
      );

      queryClient.setQueryData<VotingData>(
        ["voting-contests", user?._id],
        (previous) =>
          previous
            ? {
                ...previous,
                contests: previous.contests.map((contest) =>
                  contest.id === contestId
                    ? {
                        ...contest,
                        can_vote: false,
                        voted_photo_id: data.voted_photo_id,
                      }
                    : contest,
                ),
              }
            : previous,
      );

      return data;
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: ["voting-contests", user?._id],
      }),
  });
};
