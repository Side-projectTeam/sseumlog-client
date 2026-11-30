import { AuthGuard } from "@/components/auth/auth-guard";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { SideNav } from "@/components/navigation/side-nav";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    // 휴대폰에서는 앱 화면 그대로, 넓은 화면(lg)에서는 왼쪽 메뉴 + 본문으로 보여준다.
    // 그 사이(태블릿)는 가운데 한 열로 보여준다.
    <div className="min-h-dvh bg-field lg:flex">
      <SideNav />
      <div className="mx-auto flex min-h-dvh w-full max-w-[500px] flex-col bg-white lg:mx-0 lg:max-w-none lg:flex-1 lg:bg-field">
        <AuthGuard>
          {children}
          <BottomNav />
        </AuthGuard>
      </div>
    </div>
  );
}
