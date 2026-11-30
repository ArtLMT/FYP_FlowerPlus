import Link from "next/link";
import ProductImage from "@/components/ui/ProductImage";
import { BANNER_IMAGES } from "@/features/home/promotions";
export default function CustomOrderBanner() {
  return (
    <section className="mt-8 md:mt-12">
      <div className="mx-auto w-full max-w-[1240px] px-margin-mobile md:px-10">
        <div className="grid overflow-hidden rounded-2xl bg-neutral-raised md:min-h-[360px] md:grid-cols-[0.95fr_1.05fr] md:rounded-3xl">
          <div className="relative min-h-[210px] md:min-h-[360px]">
            <ProductImage src={BANNER_IMAGES.custom} alt="Người thợ đang sắp xếp bó hoa" sizes="(max-width: 768px) 100vw, 480px" />
          </div>
          <div className="flex flex-col items-start justify-center px-6 py-8 md:px-12 md:py-12 lg:px-16">
            <p className="m-0 mb-3 font-sans text-label font-bold tracking-badge text-primary-deep">THIẾT KẾ RIÊNG</p>
            <h2 className="m-0 font-serif text-[30px] font-medium leading-[1.15] text-text-primary md:text-[42px]">
              Một bó hoa, mang lời bạn muốn nói.
            </h2>
            <p className="m-0 mt-3 max-w-[440px] font-sans text-body leading-relaxed text-text-secondary md:mt-4 md:text-[16px]">
              Chọn kiểu cắm, hoa và số lượng. Cửa hàng xem yêu cầu trước khi duyệt.
            </p>
            <Link href="/custom" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-6 py-3 font-sans text-body-sm font-bold tracking-button text-white transition-colors hover:bg-primary-hover md:mt-7">
              Thiết kế bó hoa của bạn
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
