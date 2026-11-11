interface EmptyPageProps {
  title: string;
}

export function EmptyPage({ title }: EmptyPageProps) {
  return (
    <div className="flex flex-col gap-4 px-8 pt-6">
      <p className="text-2xl font-bold text-gray-900">{title}</p>
    </div>
  );
}
