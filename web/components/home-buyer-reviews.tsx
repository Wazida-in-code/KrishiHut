"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, A11y } from "swiper/modules";

type Review = {
  _id: string;
  rating: number;
  comment: string;
  createdAt?: string;
  cropName?: string;
  farmName?: string;
};

const fallbackReviews: Review[] = [
  {
    _id: "sample-1",
    rating: 5,
    comment:
      "The mangoes were fresh and sweet, just like buying directly from the farm. Ordering was simple and the harvest arrived on time.",
    cropName: "Mango",
    farmName: "Green Valley Farm",
  },
  {
    _id: "sample-2",
    rating: 5,
    comment:
      "I loved knowing the harvest date before paying. The vegetables felt clean, local, and honestly priced.",
    cropName: "Vegetables",
    farmName: "River Side Farmers",
  },
  {
    _id: "sample-3",
    rating: 4,
    comment:
      "Pre-ordering by kilogram made it easy for my family. The quality was good and the process felt trustworthy.",
    cropName: "Rice",
    farmName: "Golden Field Group",
  },
  {
    _id: "sample-4",
    rating: 5,
    comment:
      "The honey was pure and packed well. I could see the farm name and harvest details before ordering, which felt very safe.",
    cropName: "Mustard Honey",
    farmName: "Sirajganj Natural Farm",
  },
  {
    _id: "sample-5",
    rating: 4,
    comment:
      "Fresh potatoes at a fair price. The pre-order process was smooth and I liked getting updates from order to delivery.",
    cropName: "Potato",
    farmName: "Munshiganj Agro",
  },
  {
    _id: "sample-6",
    rating: 5,
    comment:
      "Really nice experience. The fish batch was fresh and the quantity I booked was exactly what I needed for home.",
    cropName: "Rohu Fish",
    farmName: "Jashore Pond Farm",
  },
];

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          className={star <= rating ? "size-4 fill-[#D9A441] text-[#D9A441]" : "size-4 text-[#D8DDD8]"}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const initial = (review.farmName || "K").trim().charAt(0).toUpperCase() || "K";
  return (
    <article className="flex h-full flex-col rounded-[1.75rem] border border-[#DCEADF] bg-white/90 p-6 shadow-[0_14px_40px_-28px_rgba(23,23,23,0.28)] backdrop-blur-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#2E8B57] ring-1 ring-[#2E8B57]/10">
          <Quote className="size-5" aria-hidden />
        </div>
        <Stars rating={Math.max(1, Math.min(5, Number(review.rating) || 5))} />
      </div>

      <p className="mt-5 flex-1 text-[15px] leading-relaxed text-[#44584B]">
        “{review.comment}”
      </p>

      <div className="mt-6 flex items-center gap-3 border-t border-[#EDF2EE] pt-4">
        <div className="flex size-10 items-center justify-center rounded-full bg-[#F3EBDD] text-sm font-semibold text-[#8A5A1F]">
          {initial}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#1F3A2B]">
            {review.farmName || "KrishiHut farm"}
          </p>
          <p className="truncate text-xs text-[#6A7A70]">
            Buyer review{review.cropName ? ` • ${review.cropName}` : ""}
          </p>
        </div>
      </div>
    </article>
  );
}

export function HomeBuyerReviews() {
  const [reviews] = useState<Review[]>(fallbackReviews);

  return (
    <section className="relative overflow-hidden bg-[#F6FBF7] py-16 sm:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(46,139,87,0.10),transparent_28%),radial-gradient(circle_at_85%_75%,rgba(217,164,65,0.12),transparent_28%)]" />
      <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#2E8B57]/20 to-transparent" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: "easeOut" as const }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white px-3 py-1 text-xs font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
            <Star className="size-3.5 fill-[#D9A441] text-[#D9A441]" aria-hidden />
            Buyer voices
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
            Loved by people who eat fresh
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#171717]/70">
            Real stories from buyers who pre-ordered harvests and got farm-fresh food
            with confidence.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" as const }}
          className="mt-12"
        >
          <Swiper
            modules={[Autoplay, Pagination, A11y]}
            spaceBetween={20}
            slidesPerView={1}
            speed={900}
            autoplay={{ delay: 500, disableOnInteraction: false, pauseOnMouseEnter: true, reverseDirection: true }}
            pagination={{ clickable: true }}
            loop={reviews.length > 3}
            breakpoints={{
              640: { slidesPerView: 1.2 },
              768: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className="buyer-reviews-swiper !pb-12"
          >
            {reviews.map((review) => (
              <SwiperSlide key={review._id} className="!h-auto">
                <ReviewCard review={review} />
              </SwiperSlide>
            ))}
          </Swiper>
        </motion.div>
      </div>

      <style jsx global>{`
        .buyer-reviews-swiper .swiper-pagination-bullet {
          width: 8px;
          height: 8px;
          background: #b9d8c5;
          opacity: 1;
        }
        .buyer-reviews-swiper .swiper-pagination-bullet-active {
          width: 24px;
          border-radius: 999px;
          background: #2e8b57;
        }
      `}</style>
    </section>
  );
}
