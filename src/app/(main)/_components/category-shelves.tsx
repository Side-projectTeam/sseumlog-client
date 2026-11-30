import Image from "next/image";

import { CATEGORIES } from "@/features/home/categories";
import { type CategoryId } from "@/features/home/types";
import { cn } from "@/lib/cn";

// 시안 기준 선반 3개에 3·3·2칸. 위 선반부터 왼쪽→오른쪽으로 채운다.
const SHELF_SLOTS = [3, 3, 2];

// 빈칸 뒤에 흐리게 비치는 그림. TODO: 디자인 에셋이 나오면 교체 (지금은 기존 카테고리 이미지를 재사용)
const ADD_SLOT_PREVIEWS = [
  "/images/categories/household.png",
  "/images/categories/hobby.png",
  "/images/categories/cafe.png",
];

type Slot =
  | { type: "category"; id: CategoryId }
  // order: 빈칸 순서. 칸마다 흐르는 타이밍을 어긋나게 해서 물결처럼 보이게 한다.
  | { type: "empty"; preview: string; order: number };

type Props = {
  categories: CategoryId[];
  /** 선반 아이콘은 기록한 카테고리를 보여줄 뿐, 누르면 카테고리 구분 없이 전체 기록을 연다 */
  onOpenRecords: () => void;
  onAdd: () => void;
};

export function CategoryShelves({ categories, onOpenRecords, onAdd }: Props) {
  let index = 0;
  let emptyIndex = 0;
  const shelves = SHELF_SLOTS.map((count) =>
    Array.from({ length: count }, (): Slot => {
      const id = categories[index++];
      return id
        ? { type: "category", id }
        : {
            type: "empty",
            preview: ADD_SLOT_PREVIEWS[emptyIndex % ADD_SLOT_PREVIEWS.length],
            order: emptyIndex++,
          };
    }),
  );

  return (
    <section aria-label="소비 카테고리" className="relative flex min-h-0 flex-1 flex-col">
      {/* 시안 간격은 30px. 화면이 낮으면 12px까지 줄인다. */}
      {/* 넓은 화면(lg)에서는 시안 폭(모바일 한 열)으로 가운데에 둔다. */}
      <div className="flex flex-col gap-[clamp(12px,3.5dvh,30px)] px-5 pt-[clamp(12px,3.5dvh,30px)] lg:mx-auto lg:w-full lg:max-w-[440px] lg:pt-[clamp(30px,8dvh,80px)]">
        {shelves.map((slots, i) => (
          <Shelf
            key={i}
            slots={slots}
            firstIndex={SHELF_SLOTS.slice(0, i).reduce((a, b) => a + b, 0)}
            align={i === 0 ? "start" : "end"}
            onOpenRecords={onOpenRecords}
            onAdd={onAdd}
          />
        ))}
      </div>

      {/* 캐릭터 머리 위 여백. 시안은 70px이고, 화면이 낮으면 0까지 줄어 캐릭터가 오른쪽 아래 선반 옆으로 올라온다. */}
      <div aria-hidden className="min-h-0 flex-[1_1_70px]" />
      <Floor />
    </section>
  );
}

function Shelf({
  slots,
  firstIndex,
  align,
  onOpenRecords,
  onAdd,
}: { slots: Slot[]; firstIndex: number; align: "start" | "end" } & Pick<
  Props,
  "onOpenRecords" | "onAdd"
>) {
  return (
    <div className={cn("flex flex-col", align === "end" && "items-end")}>
      <ul className="relative z-[1] flex">
        {slots.map((slot, i) => (
          <li
            key={slot.type === "category" ? slot.id : `empty-${i}`}
            className="flex h-[70px] w-[77px] items-end justify-center motion-safe:animate-rise-in"
            style={{ animationDelay: `${120 + (firstIndex + i) * 55}ms` }}
          >
            {slot.type === "category" ? (
              <CategoryItem id={slot.id} onClick={onOpenRecords} />
            ) : (
              <AddSlot preview={slot.preview} order={slot.order} onClick={onAdd} />
            )}
          </li>
        ))}
      </ul>
      <div
        aria-hidden
        className="-mt-1 h-[21px] rounded-md bg-shelf shadow-[0_10px_16px_-4px_rgba(93,94,247,0.25)] ring-1 ring-white/70 ring-inset"
        style={{ width: slots.length * 77 }}
      />
    </div>
  );
}

function CategoryItem({ id, onClick }: { id: CategoryId; onClick: () => void }) {
  const { name, image } = CATEGORIES[id];

  return (
    <button
      type="button"
      aria-label={`${name}, 전체 소비 기록 보기`}
      onClick={onClick}
      className="flex h-[60px] origin-bottom items-end transition-transform duration-200 ease-[var(--ease-spring)] hover:-translate-y-1 active:scale-90"
    >
      {image ? (
        <Image src={image} width={106} height={92} alt="" className="max-h-full w-auto" />
      ) : (
        // TODO: 아이콘 에셋이 없는 카테고리는 이름으로 대신 보여준다
        <span className="mb-1 flex size-14 items-center justify-center rounded-2xl bg-white/70 text-xs font-semibold text-primary shadow-sm">
          {CATEGORIES[id].shortName}
        </span>
      )}
    </button>
  );
}

// Figma: 64×64, 배경 #FFFFFF 10%, + 선 3px Brand/Purple/Primary
function AddSlot({
  preview,
  order,
  onClick,
}: {
  preview: string;
  order: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="소비방 꾸미기"
      onClick={onClick}
      className="relative mb-1 flex size-16 items-center justify-center overflow-hidden rounded-[14px] text-primary ring-1 ring-white/80 transition-transform duration-200 ease-[var(--ease-spring)] ring-inset hover:scale-105 active:scale-90"
    >
      <Image
        src={preview}
        width={106}
        height={92}
        alt=""
        // 흐린 그림이 천천히 일렁이며 흐른다. 칸마다 시작 지점을 달리해 같이 움직이지 않게 한다.
        className="absolute inset-0 size-full scale-125 object-cover opacity-80 blur-[7px] motion-safe:animate-drift"
        style={{ animationDelay: `${-order * 2.7}s` }}
      />
      <span aria-hidden className="absolute inset-0 bg-white/10" />
      {/* 빛이 왼쪽 칸부터 차례로 쓸고 지나간다 */}
      <span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.55)_50%,transparent_75%)] motion-safe:animate-sheen motion-reduce:hidden"
        style={{ animationDelay: `${1.2 + order * 0.18}s` }}
      />
      <svg viewBox="0 0 20 20" fill="none" aria-hidden className="relative size-5">
        <path
          d="M10 1.5v17M1.5 10h17"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

function Floor() {
  return (
    <div aria-hidden className="relative">
      {/* TODO: 캐릭터 원본 에셋으로 교체 (시안 캡쳐에서 잘라낸 임시 이미지) */}
      <Image
        src="/images/home/pig.png"
        width={290}
        height={249}
        alt=""
        priority
        className="absolute bottom-[18px] left-[25px] z-[1] w-[157px] motion-safe:animate-float lg:left-[calc(50%-195px)]"
      />
      <div className="h-5 bg-shelf" />
      <div className="h-[54px] border-t border-[#d3d8f8] bg-floor" />
    </div>
  );
}
