type PageTitleProps = {
  title: string;
  description?: string;
};

export function PageTitle({ title, description }: PageTitleProps) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--ccme-primary)] sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-3xl text-sm text-[var(--ccme-muted)] sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
