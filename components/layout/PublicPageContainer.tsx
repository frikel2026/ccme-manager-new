import type { ReactNode } from "react";

type PublicPageContainerProps = {
  children: ReactNode;
  className?: string;
};

export function PublicPageContainer({
  children,
  className = "",
}: PublicPageContainerProps) {
  return (
    <div
      className={`mx-auto w-full min-w-0 max-w-6xl px-6 py-12 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
