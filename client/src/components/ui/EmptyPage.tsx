interface EmptyPageProps {
  title: string;
}

export function EmptyPage({ title }: EmptyPageProps) {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4 md:px-8 md:pt-6">
      <p className="text-xl font-bold text-gray-900 sm:text-2xl">{title}</p>
    </div>
  );
}
