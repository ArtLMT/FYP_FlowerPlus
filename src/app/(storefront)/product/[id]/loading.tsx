import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";

/** Shown at once while a product loads on the server: the photo and buy box in their real places. */
export default function ProductLoading() {
  return (
    <SkeletonGroup label="Đang tải sản phẩm..." className="mx-auto w-full max-w-[1240px] md:px-10 md:pt-6">
      <Skeleton className="mb-5 hidden h-4 w-64 md:block" />
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-12">
        <div>
          <Skeleton className="aspect-square w-full rounded-none md:rounded-2xl" />
          <div className="flex gap-3 px-5 pt-3 md:px-0 md:pt-4">
            {[0, 1, 2].map((index) => <Skeleton key={index} className="h-16 w-16 rounded-[10px] md:h-20 md:w-20" />)}
          </div>
        </div>
        <div className="px-5 pt-5 md:px-0 md:pt-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-2 h-10 w-4/5 md:h-12" />
          <Skeleton className="mt-4 h-16 w-full rounded-2xl" />
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-11/12" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-6 hidden h-12 w-full rounded-full md:block" />
        </div>
      </div>
    </SkeletonGroup>
  );
}
