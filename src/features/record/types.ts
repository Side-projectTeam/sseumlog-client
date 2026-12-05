import type { CategoryId } from "@/features/home/types";

export type Satisfaction = "VERY_SATISFIED" | "SATISFIED" | "NORMAL" | "DISAPPOINTED";

export type Emotion = "JOY" | "PROUD" | "EXCITED" | "COMFORT" | "REGRET" | "BURDEN";

export type SpendingRecord = {
  id: number;
  /** 사진 주소. 사진 없이 등록하면 null */
  imageUrl: string | null;
  price: number;
  /** YYYY-MM-DD */
  purchasedAt: string;
  category: CategoryId;
  satisfaction: Satisfaction;
  emotion: Emotion;
  memo: string;
  place: string;
  /** 사용자가 직접 표시한 계획 외 소비 여부 */
  unplanned: boolean;
  liked: boolean;
};

export type SpendingRecordInput = Omit<SpendingRecord, "id" | "liked">;
