"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
};
export function AppLink({ href, ...props }: Props) {
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (!navigator.onLine) {
          event.preventDefault();
          window.location.assign(href);
        }
      }}
    />
  );
}
