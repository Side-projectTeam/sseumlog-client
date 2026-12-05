"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import { ChevronRightIcon } from "@/components/icons/chevron-icons";
import { startKakaoLink, updateMyProfile } from "@/features/user/api";
import { useMyProfile, useSetMyProfile, useUploadProfileImage } from "@/features/user/queries";
import { profileFormSchema, type ProfileForm } from "@/features/user/schemas";
import { useReauthStore } from "@/features/user/store";
import type { Profile } from "@/features/user/types";
import { useHydrated } from "@/hooks/use-hydrated";
import { getApiErrorMessage } from "@/lib/api/client";

import { MyPhoneField, MyTextField } from "../../_components/fields";
import { MyHeader } from "../../_components/my-header";
import { ProfileAvatar } from "../../_components/profile-avatar";

export function ProfileScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  // 토큰은 sessionStorage에 있어서 서버 렌더링 때는 알 수 없다.
  const storedToken = useReauthStore((s) => s.reauthToken);
  const reauthToken = hydrated ? storedToken : null;
  const { data: profile } = useMyProfile();

  // 재인증을 거치지 않고 들어오면 확인 화면으로 보낸다.
  useEffect(() => {
    if (hydrated && !reauthToken) router.replace("/my/verify-password");
  }, [hydrated, reauthToken, router]);

  return (
    <main className="flex flex-1 flex-col bg-field motion-safe:animate-page-in">
      <MyHeader backHref="/my" />

      <div className="flex flex-1 flex-col px-4 pt-6 lg:mx-auto lg:w-full lg:max-w-[480px] lg:pt-10 lg:pb-12">
        <h1 className="text-center text-lg font-semibold">회원정보 수정</h1>
        {reauthToken && profile ? (
          <ProfileEditForm profile={profile} reauthToken={reauthToken} />
        ) : (
          <div
            aria-hidden
            className="mx-auto mt-8 size-[84px] animate-pulse rounded-full bg-white"
          />
        )}
      </div>
    </main>
  );
}

function ProfileEditForm({ profile, reauthToken }: { profile: Profile; reauthToken: string }) {
  const router = useRouter();
  const setReauthToken = useReauthStore((s) => s.setReauthToken);
  const setProfile = useSetMyProfile();
  const imageMutation = useUploadProfileImage();
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { nickname: profile.nickname, phoneNumber: profile.phoneNumber },
  });

  const saveMutation = useMutation({
    mutationFn: (values: ProfileForm) => updateMyProfile(values, reauthToken),
    onSuccess: async (updated) => {
      await setProfile(updated);
      setReauthToken(null);
      router.push("/my");
    },
  });

  const kakaoLinkMutation = useMutation({
    mutationFn: () => startKakaoLink(reauthToken),
    onSuccess: (url) => window.location.assign(url),
  });

  const submit = handleSubmit((values) => saveMutation.mutate(values));

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={imageMutation.isPending}
        aria-label="프로필 사진 변경"
        className="relative mx-auto mt-8 rounded-full disabled:opacity-60"
      >
        <ProfileAvatar imageUrl={profile.imageUrl} size={84} />
        {imageMutation.isPending && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-[11px] text-white">
            올리는 중
          </span>
        )}
        {/* 시안의 오른쪽 아래 + 표시 */}
        <span
          aria-hidden
          className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full bg-white text-base leading-none font-semibold text-muted shadow-[0_1px_3px_rgba(0,0,0,0.15)]"
        >
          +
        </span>
      </button>
      {/* 사진은 고르면 바로 올린다 (재인증 없이 바꿀 수 있는 API) */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) imageMutation.mutate(file);
          e.target.value = "";
        }}
      />
      {imageMutation.isError && (
        <p role="alert" className="mt-2 text-center text-xs text-danger">
          {getApiErrorMessage(imageMutation.error)}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-5">
        {profile.emailLinked && (
          <MyTextField
            id="email"
            label="이메일 (수정불가)"
            type="email"
            value={profile.email ?? ""}
            readOnly
            className="text-muted"
          />
        )}
        {/* 이름 칸이지만 서버에서 바꿀 수 있는 값은 nickname이다. (카카오 가입자는 카카오 닉네임) */}
        <MyTextField
          id="nickname"
          label="이름"
          autoComplete="name"
          placeholder="이름 입력"
          maxLength={30}
          error={errors.nickname?.message}
          {...register("nickname")}
        />
        <MyPhoneField
          id="phoneNumber"
          label="전화번호"
          error={errors.phoneNumber?.message}
          {...register("phoneNumber", {
            onChange: (e) => {
              e.target.value = e.target.value.replace(/\D/g, "");
            },
          })}
        />

        {/* TODO: 시안의 "비밀번호 변경" 메뉴는 로그인 상태 비밀번호 변경 API가 생기면 추가 */}
        <div className="flex flex-col gap-2">
          {profile.emailLinked ? (
            <MenuRow
              label="카카오톡 계정 연결"
              onClick={() => kakaoLinkMutation.mutate()}
              disabled={kakaoLinkMutation.isPending || kakaoLinkMutation.isSuccess}
            />
          ) : (
            // 시안에 없는 메뉴. 카카오로만 가입한 계정에 이메일 로그인을 추가한다.
            <MenuRow label="이메일 계정 연결" onClick={() => router.push("/my/email-link")} />
          )}
          {kakaoLinkMutation.isError && (
            <p role="alert" className="text-[11px] text-danger">
              {getApiErrorMessage(kakaoLinkMutation.error)}
            </p>
          )}
        </div>
      </div>

      {saveMutation.isError && (
        <p role="alert" className="mt-4 text-center text-sm text-danger">
          {getApiErrorMessage(saveMutation.error)}
        </p>
      )}

      {/* 하단 탭 위에 떠 있는 저장 버튼 */}
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom)+12px)] mt-auto pt-6 pb-3">
        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="h-[50px] w-full rounded-lg bg-primary text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
        >
          저장
        </button>
      </div>
    </form>
  );
}

function MenuRow({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-[46px] items-center justify-between rounded-lg bg-white px-4 text-[13px] transition-opacity disabled:opacity-60"
    >
      {label}
      <ChevronRightIcon className="size-5" />
    </button>
  );
}
