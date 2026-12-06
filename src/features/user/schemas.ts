import { z } from "zod";

import {
  emailSchema,
  nameSchema,
  passwordSchema,
  phoneNumberSchema,
} from "@/features/auth/schemas";

export const verifyPasswordSchema = z.object({
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

export const profileFormSchema = z.object({
  name: nameSchema,
  phoneNumber: phoneNumberSchema,
});

/** 로그인 상태 비밀번호 변경 (마이 → 회원정보 수정 → 비밀번호 변경) */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "현재 비밀번호를 입력해 주세요."),
    newPassword: passwordSchema,
    newPasswordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((v) => v.newPassword === v.newPasswordConfirm, {
    path: ["newPasswordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

/** 카카오로 가입한 계정에 이메일 로그인을 추가할 때 */
export const emailLinkFormSchema = z
  .object({
    email: z.string().min(1, "이메일을 입력해 주세요.").pipe(emailSchema),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

export const feedbackSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "내용을 입력해 주세요.")
    .max(500, "피드백은 500자까지 쓸 수 있어요."),
});

export type VerifyPasswordForm = z.infer<typeof verifyPasswordSchema>;
export type ProfileForm = z.infer<typeof profileFormSchema>;
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
export type EmailLinkForm = z.infer<typeof emailLinkFormSchema>;
export type FeedbackForm = z.infer<typeof feedbackSchema>;
