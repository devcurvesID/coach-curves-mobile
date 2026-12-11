import { FullscreenImage } from "@/components/ui/fullscreen-image";
import type { VotingPhoto as Photo } from "@/hooks/useVoting";
import { tokenCache } from "@/utils/cache";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, Text, View } from "react-native";

interface VotingPhotoProps {
  photo: Photo;
  previewHeight?: number;
}

export function VotingPhoto({ photo, previewHeight }: VotingPhotoProps) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(Platform.OS === "web");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoading(true);
    setFailed(false);
  }, [photo.image_path]);

  useEffect(() => {
    let active = true;
    void tokenCache?.getToken("accessToken").then((value) => {
      if (active) {
        setToken(value);
        setReady(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const source = {
    uri: `${process.env.EXPO_PUBLIC_API_URL}${photo.image_path}`,
    headers: {
      "x-platform-os": Platform.OS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };

  return (
    <FullscreenImage
      accessibilityLabel={`Buka foto ${photo.label} dalam layar penuh`}
      thumbnailStyle={{ width: "100%" }}
      thumbnail={
        <View
          style={{
            aspectRatio: previewHeight ? undefined : 0.85,
            height: previewHeight,
            width: "100%",
            overflow: "hidden",
            borderRadius: 16,
            backgroundColor: "#F3E8FF",
          }}
        >
          {ready ? (
            <Image
              source={source}
              style={{ width: "100%", height: "100%" }}
              resizeMode={previewHeight ? "contain" : "cover"}
              onLoadEnd={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setFailed(true);
              }}
            />
          ) : null}
          {(loading || !ready) && !failed ? (
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator color="#6F3FA0" />
            </View>
          ) : null}
          {failed ? (
            <View className="absolute inset-0 items-center justify-center p-3">
              <Text className="text-center text-xs text-purple-800">
                Foto belum dapat dimuat
              </Text>
            </View>
          ) : null}
        </View>
      }
      fullscreenContent={({ width, height }) => (
        <Image source={source} style={{ width, height }} resizeMode="contain" />
      )}
    />
  );
}
