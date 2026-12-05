import Image from "next/image";
import { type ReactNode } from "react";

type Props = {
  title: string;
  description: ReactNode;
  children: ReactNode;
};

export function ResultCard({ title, description, children }: Props) {
  return (
    <section className="-mx-2 mt-2 flex flex-col rounded-xl bg-white px-3 pt-6 pb-4">
      <h2 className="text-center text-xl font-bold text-primary">{title}</h2>
      <Image
        src="/images/pig-face.png"
        alt=""
        width={82}
        height={82}
        className="mx-auto mt-5 size-[82px]"
      />
      <p className="mt-6 text-center text-sm leading-[1.6]">{description}</p>
      {children}
    </section>
  );
}
