import { z } from "zod";

// 서버 SignupRequest 검증 규칙과 동일하게 맞춘다.
export const emailSchema = z.email("올바른 이메일 형식이 아니에요.");

export const passwordSchema = z
  .string()
  .min(8, "비밀번호는 8~16자로 입력해 주세요.")
  .max(16, "비밀번호는 8~16자로 입력해 주세요.")
  .regex(
    /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^&*])[A-Za-z0-9!@#$%^&*]+$/,
    "영문, 숫자, 특수문자(!@#$%^&*)를 모두 포함해 주세요.",
  );

export const phoneNumberSchema = z
  .string()
  .regex(/^010[0-9]{8}$/, "010으로 시작하는 숫자 11자리를 입력해 주세요.");

// 회원가입 필수 동의 (이메일 가입, 카카오 첫 가입 모두)
const agreementsShape = {
  termsAgreed: z.boolean().refine((v) => v, "이용약관에 동의해 주세요."),
  privacyCollectionAgreed: z.boolean().refine((v) => v, "개인정보 수집·이용에 동의해 주세요."),
};

export const agreementsSchema = z.object(agreementsShape);

export const loginSchema = z.object({
  email: z.string().min(1, "이메일을 입력해 주세요.").pipe(emailSchema),
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

export const signupSchema = z
  .object({
    email: z.string().min(1, "이메일을 입력해 주세요.").pipe(emailSchema),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
    name: z
      .string()
      .min(2, "이름은 2~10자로 입력해 주세요.")
      .max(10, "이름은 2~10자로 입력해 주세요.")
      .regex(/^[가-힣a-zA-Z ]+$/, "이름은 한글 또는 영문만 입력할 수 있어요."),
    phoneNumber: phoneNumberSchema,
    ...agreementsShape,
  })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

export const findEmailSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요."),
  phoneNumber: phoneNumberSchema,
});

export const findPasswordSchema = z.object({
  email: z.string().min(1, "이메일을 입력해 주세요.").pipe(emailSchema),
});

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    newPasswordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((v) => v.newPassword === v.newPasswordConfirm, {
    path: ["newPasswordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type SignupForm = z.infer<typeof signupSchema>;
export type AgreementsForm = z.infer<typeof agreementsSchema>;
export type FindEmailForm = z.infer<typeof findEmailSchema>;
export type FindPasswordForm = z.infer<typeof findPasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
