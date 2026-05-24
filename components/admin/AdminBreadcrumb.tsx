import Link from "next/link";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export type BreadcrumbItemDef = {
  label: string;
  href?: string;
};

type Props = {
  items: BreadcrumbItemDef[];
};

export function AdminBreadcrumb({ items }: Props) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const href = item.href;

          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {isLast || !href ? (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                ) : (
                  // Single <a> via Link — do not wrap in BreadcrumbLink (nested anchors).
                  <Link
                    href={href}
                    className="transition-colors hover:text-[var(--ccme-primary)]"
                  >
                    {item.label}
                  </Link>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
