/** 데모 번들 전용: next/link → 해시 라우팅 <a> */
import type { AnchorHTMLAttributes, ReactNode } from "react";

export default function Link({ href, children, ...rest }: { href: string; children?: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={`#${href}`} {...rest}>
      {children}
    </a>
  );
}
