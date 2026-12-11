import { VotingPhoto } from "@/components/voting/voting-photo";
import type { VotingContest } from "@/hooks/useVoting";

export function VotingBanner({ contest }: { contest: VotingContest }) {
  if (!contest.banner_path) return null;

  return (
    <VotingPhoto
      photo={{
        id: contest.id,
        label: `Banner ${contest.title}`,
        image_path: contest.banner_path,
      }}
      previewHeight={200}
    />
  );
}
