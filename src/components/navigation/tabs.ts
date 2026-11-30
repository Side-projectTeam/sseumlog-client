import { ChartIcon, HomeIcon, UserIcon } from "@/components/icons/nav-icons";

export const TABS = [
  { href: "/", label: "홈", Icon: HomeIcon },
  { href: "/spending", label: "소비", Icon: ChartIcon },
  { href: "/my", label: "마이", Icon: UserIcon },
] as const;

export const isTabActive = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);
