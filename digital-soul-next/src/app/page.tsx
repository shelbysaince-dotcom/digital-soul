"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Brain, BookOpen, Shield } from "lucide-react";
import { Inter } from "next/font/google";
import { useRouter } from "next/navigation";

type Lang = "ua" | "en";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

function getBrowserLang(): Lang {
  if (typeof navigator === "undefined") return "en";

  const raw = navigator.language?.toLowerCase?.() ?? "";
  if (raw.startsWith("uk") || raw.startsWith("ua")) return "ua";
  return "en";
}

const fadeInUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

const cardsContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const cardsItem = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
};

export default function Page() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>(() => getBrowserLang());

  const copy = useMemo(() => {
    const isUa = lang === "ua";
    return {
      isUa,
      heroTitle: isUa ? "твоє емоційне та розумне digital-серце" : "your emotional and intelligent digital-heart",
      heroSubtitle: isUa
        ? "AI-компаньйон з емоційним інтелектом, який пам'ятає твої почуття. Миттєва відповідь, 24/7 підтримка, глибокі розмови."
        : "An AI companion with emotional intelligence that remembers your feelings. Instant responses, 24/7 support, deep conversations.",
      startCta: isUa ? "Почати" : "Start",
      tryCta: isUa ? "Спробувати" : "Try",
      pricingLabel: "Pricing",
      pricingPrice: isUa ? "1999 грн/міс" : "$99.99/mo",
      pricingHint: isUa ? "Ніяких прихованих платежів." : "No hidden fees.",
      pricingButton: isUa ? "Обрати план" : "Choose plan",
      benefits: [
        {
          title: isUa ? "Емоційний інтелект" : "Emotional intelligence",
          description: isUa ? "Розуміння почуттів." : "Understanding your feelings.",
          icon: Brain,
        },
        {
          title: isUa ? "Глибока пам'ять" : "Deep memory",
          description: isUa ? "Ми нічого не забуваємо." : "We never forget anything.",
          icon: BookOpen,
        },
        {
          title: isUa ? "Приватність" : "Privacy",
          description: isUa ? "Твої дані захищені." : "Your data is protected.",
          icon: Shield,
        },
      ],
    };
  }, [lang]);

  return (
    <div className={`min-h-screen bg-[#000000] text-[#FFFFFF] ${inter.className}`}>
      <div className="relative min-h-screen flex items-center justify-center text-center px-6">
        <motion.div className="absolute left-8 top-8 font-bold tracking-tight" {...fadeInUp}>
          digital.soul
        </motion.div>

        <motion.div className="absolute right-8 top-8" {...fadeInUp}>
          <div className="inline-flex items-center rounded-md border border-gray-800 bg-[#000000] p-1">
            <button
              type="button"
              onClick={() => setLang("ua")}
              className={[
                "px-3 py-2 rounded-md text-sm font-semibold tracking-tight transition",
                lang === "ua" ? "bg-white text-black" : "bg-transparent text-gray-400 hover:text-white",
              ].join(" ")}
              aria-pressed={lang === "ua"}
            >
              UA
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={[
                "px-3 py-2 rounded-md text-sm font-semibold tracking-tight transition",
                lang === "en" ? "bg-white text-black" : "bg-transparent text-gray-400 hover:text-white",
              ].join(" ")}
              aria-pressed={lang === "en"}
            >
              EN
            </button>
          </div>
        </motion.div>

        <div className="w-full max-w-3xl">
          <motion.h1 className="text-white font-bold tracking-tight text-4xl sm:text-5xl" {...fadeInUp}>
            {copy.heroTitle}
          </motion.h1>

          <motion.p className="mt-5 text-gray-400 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed" {...fadeInUp}>
            {copy.heroSubtitle}
          </motion.p>

          <motion.div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center" {...fadeInUp}>
            <button
              type="button"
              className="rounded-md bg-white text-black font-semibold tracking-tight px-5 py-3 transition-transform hover:scale-105"
              onClick={() => router.push("/chat")}
            >
              {copy.startCta}
            </button>
            <button
              type="button"
              className="rounded-md border border-gray-800 bg-[#000000] text-white font-semibold tracking-tight px-5 py-3 transition-transform hover:scale-105"
            >
              {copy.tryCta}
            </button>
          </motion.div>

          <motion.section className="mt-10 rounded-md border border-gray-800 mx-auto max-w-xl p-5 text-center" {...fadeInUp}>
            <div className="text-gray-400 text-sm tracking-widest uppercase">{copy.pricingLabel}</div>
            <div className="mt-3 flex items-baseline justify-center gap-4">
              <div className="text-white font-bold tracking-tight text-4xl">{copy.pricingPrice}</div>
            </div>
            <div className="mt-2 text-gray-400 text-sm">{copy.pricingHint}</div>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                className="rounded-md bg-white text-black font-semibold tracking-tight px-5 py-3 transition-transform hover:scale-105"
              >
                {copy.pricingButton}
              </button>
            </div>
          </motion.section>
        </div>
      </div>

      <section className="py-16 px-6">
        <div className="mx-auto max-w-5xl">
          <motion.div variants={cardsContainer} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {copy.benefits.map((b) => {
                const Icon = b.icon;
                return (
                  <motion.article
                    key={b.title}
                    className="rounded-md border border-gray-800 bg-[#000000] p-6 text-left"
                    variants={cardsItem}
                  >
                    <div className="h-11 w-11 rounded-md border border-gray-800 flex items-center justify-center">
                      <Icon className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="mt-5 font-bold tracking-tight text-white">{b.title}</div>
                    <div className="mt-2 text-gray-400 leading-relaxed">{b.description}</div>
                  </motion.article>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
