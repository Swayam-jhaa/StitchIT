"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate } from "animejs";


import { ProductCard } from "@/components/catalog/ProductCard";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";

interface FeaturedProduct {
  id: string;
  name: string;
  slug: string;
  pricingType: string;
  basePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  categoryName: string | null;
  firstImageUrl: string | null;
  firstImageAlt: string | null;
  variantCount: number;
  isFeatured: boolean;
}

interface HomeClientProps {
  featuredProducts: FeaturedProduct[];
}

export function HomeClient({ featuredProducts }: HomeClientProps) {
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const testimonialCardRef = useRef<HTMLDivElement>(null);

  const testimonials = [
    {
      text: "Finally, a tailor who gets my measurements right the first time. The Anarkali I ordered fits like a dream.",
      name: "Priya Raghunath",
      loc: "Mumbai, Maharashtra",
      init: "PR",
    },
    {
      text: "I was skeptical about pay-after-delivery but StitchIT delivered flawlessly. My lehenga was stunning.",
      name: "Anjali Kapoor",
      loc: "Delhi, NCR",
      init: "AK",
    },
    {
      text: "The measurement system is gold. Professional, quick, and my shirt fits better than anything off the rack.",
      name: "Rahul Sharma",
      loc: "Bangalore, Karnataka",
      init: "RS",
    },
  ];

  useEffect(() => {
    if (testimonialCardRef.current) {
      animate(testimonialCardRef.current, {
        opacity: [0, 1],
        scale: [0.97, 1],
        translateY: [15, 0],
        duration: 500,
        easing: "easeOutQuad",
      });
    }
  }, [activeTestimonial]);

  // Float animations for hero absolute visual cards
  useEffect(() => {

    animate(".hero-float-card-1", {
      translateY: [-8, 8],
      direction: "alternate",
      loop: true,
      duration: 3200,
      easing: "easeInOutSine",
    });

    animate(".hero-float-card-2", {
      translateY: [6, -6],
      direction: "alternate",
      loop: true,
      duration: 2800,
      easing: "easeInOutSine",
    });

    animate(".hero-float-card-3", {
      translateY: [-5, 5],
      direction: "alternate",
      loop: true,
      duration: 3000,
      easing: "easeInOutSine",
    });
  }, []);

  // Stats number count animation
  const statsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!statsRef.current) return;

    const animateStats = () => {
      const counters = [
        { selector: ".stat-counter-1", target: 12000, suffix: "+" },
        { selector: ".stat-counter-2", target: 850, suffix: "+" },
        { selector: ".stat-counter-3", target: 4.9, suffix: "★", decimals: 1 },
        { selector: ".stat-counter-4", target: 12, suffix: "K+" },
        { selector: ".stat-counter-5", target: 850, suffix: "+" },
        { selector: ".stat-counter-6", target: 15, suffix: "+" },
        { selector: ".stat-counter-7", target: 4.9, suffix: "★", decimals: 1 },
        { selector: ".stat-counter-8", target: 48, suffix: "hr" },
      ];

      counters.forEach(({ selector, target, suffix, decimals = 0 }) => {
        const els = document.querySelectorAll(selector);
        els.forEach((el) => {
          if (!el) return;
          const obj = { val: 0 };
          animate(obj, {
            val: target,
            round: decimals === 0 ? 1 : 10,
            easing: "easeOutExpo",
            duration: 2000,
            onUpdate: () => {
              el.textContent =
                (decimals === 0
                  ? Math.floor(obj.val).toLocaleString()
                  : obj.val.toFixed(decimals)) + suffix;
            },
          });
        });
      });
    };

    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateStats();
              if (observer) {
                observer.unobserve(entry.target);
              }
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(statsRef.current);
    } else {
      animateStats();
    }

    // Parallax effect
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const parallaxWrappers = document.querySelectorAll('.hero-parallax-wrapper');
      parallaxWrappers.forEach((wrapper, i) => {
        const speed = (i + 1) * 0.12;
        (wrapper as HTMLElement).style.transform = `translateY(${scrollY * speed}px)`;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (observer) {
        observer.disconnect();
      }
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div className="overflow-x-hidden bg-stitch-surface transition-colors duration-300">
      {/* HERO */}
      <div className="relative overflow-hidden border-b border-stitch-border/30">
        <div className="absolute inset-0 bg-stitch-weave pointer-events-none" />
        <div className="px-8 md:px-16 pt-16 md:pt-24 pb-16 md:pb-24 max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 items-center relative z-10">

        <div>
          <AnimatedContainer type="fade-up" delay={100} triggerOnScroll={false}>
            <div className="inline-flex items-center gap-2 bg-stitch-cream border border-stitch-gold-light rounded-full px-4 py-1.5 text-xs font-medium text-stitch-gold-dark uppercase tracking-wider mb-6 select-none">
              ✦ India&apos;s Premium Tailoring Platform
            </div>
          </AnimatedContainer>

          <AnimatedContainer type="fade-up" delay={200} triggerOnScroll={false}>
            <h1 className="font-heading text-5xl md:text-7xl lg:text-[80px] font-light leading-[1.05] tracking-tight mb-6 text-stitch-ink">
              Fashion Crafted
              <br />
              <em className="italic text-stitch-gold font-serif">Just for You</em>
            </h1>
          </AnimatedContainer>

          <AnimatedContainer type="fade-up" delay={300} triggerOnScroll={false}>
            <p className="text-base md:text-lg text-stitch-muted max-w-[480px] mb-10 leading-relaxed font-light">
              Upload your design, share your measurements, and receive perfectly
              stitched garments — delivered to your doorstep with care.
            </p>
          </AnimatedContainer>

          <AnimatedContainer type="fade-up" delay={400} triggerOnScroll={false}>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white dark:bg-stitch-gold dark:text-stitch-ink-dark px-7 py-3.5 text-sm font-medium transition-all hover:bg-stitch-gold hover:text-stitch-ink-dark hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
              >
                📤 Explore Collection
              </Link>
              <Link
                href="/measurements"
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-transparent text-stitch-ink px-7 py-3.5 text-sm font-medium transition-all hover:border-stitch-ink-dark hover:bg-stitch-cream hover:-translate-y-0.5 active:translate-y-0"
              >
                📐 My Measurements
              </Link>
            </div>
          </AnimatedContainer>

          {/* Stats */}
          <div ref={statsRef}>
            <AnimatedContainer type="stagger-fade-up" delay={550} staggerDelay={80} triggerOnScroll={false} className="mt-12 flex gap-8">
              {[
                { class: "stat-counter-1", valVal: "0+", label: "Happy Customers" },
                { class: "stat-counter-2", valVal: "0+", label: "Expert Tailors" },
                { class: "stat-counter-3", valVal: "0★", label: "Avg. Rating" },
              ].map((stat, i) => (
                <div key={i} className="flex items-center gap-8">
                  <div>
                    <div className={`${stat.class} font-heading text-2xl md:text-3xl font-semibold text-stitch-ink min-w-[90px]`}>
                      {stat.valVal}
                    </div>
                    <div className="text-xs text-stitch-muted mt-0.5 whitespace-nowrap">
                      {stat.label}
                    </div>
                  </div>
                  {i < 2 && (
                    <div className="w-px h-10 bg-stitch-border hidden md:block" />
                  )}
                </div>
              ))}
            </AnimatedContainer>
          </div>
        </div>

        {/* Hero Visual Cards */}
        <div className="relative h-[480px] md:h-[560px] hidden lg:block">
          {/* Card 1 */}
          <div className="hero-parallax-wrapper" style={{ position: 'absolute', top: 0, right: 0, width: '320px', zIndex: 20 }}>
            <div className="hero-float-card-1 bg-white border border-stitch-border rounded-[20px] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.06)] hover:shadow-[0_25px_65px_rgba(139,105,20,0.08)] transition-shadow duration-500">
              <div className="w-full h-[200px] bg-gradient-to-br from-stitch-cream to-stitch-gold-light/35 rounded-xl flex items-center justify-center text-5xl mb-4 select-none relative overflow-hidden group">
                <span className="group-hover:scale-110 transition-transform duration-500 inline-block">👗</span>
              </div>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 bg-stitch-cream border border-stitch-gold-light rounded-full px-3 py-1 text-[11px] font-medium text-stitch-gold-dark select-none">
                    ✓ Kurti
                  </span>
                  <div className="font-heading text-lg font-medium mt-1 text-stitch-ink">
                    Anarkali Design
                  </div>
                </div>
                <div className="text-sm font-semibold text-stitch-gold-dark">
                  ₹1,200
                </div>
              </div>
              <div className="text-xs text-stitch-muted">
                Tailoring in Progress
              </div>
              <div className="h-1.5 bg-stitch-border rounded-full overflow-hidden mt-2.5">
                <div className="h-full bg-stitch-gold rounded-full w-[68%]" />
              </div>
              <div className="flex justify-between mt-1.5 text-[11px] text-stitch-muted">
                <span>Measurement ✓</span>
                <span>68% done</span>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="hero-parallax-wrapper" style={{ position: 'absolute', bottom: '80px', left: 0, width: '240px', zIndex: 10 }}>
            <div className="hero-float-card-2 bg-white border border-stitch-border rounded-[20px] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.06)] hover:shadow-[0_25px_65px_rgba(139,105,20,0.06)] transition-shadow duration-500">
              <div className="text-2xl mb-3 select-none">📐</div>
              <div className="text-sm font-medium mb-1.5 text-stitch-ink">
                Smart Measurements
              </div>
              <div className="text-xs text-stitch-muted mb-3">
                Perfectly fitted, every time
              </div>
              <div className="flex gap-1 flex-wrap">
                {["Chest: 36\"", "Length: 48\"", "Sleeve: 24\""].map(
                  (chip, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center bg-stitch-cream border border-stitch-border rounded-full px-3 py-1 text-xs font-medium text-stitch-ink2 select-none"
                    >
                      {chip}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="hero-parallax-wrapper" style={{ position: 'absolute', top: '200px', left: '60px', zIndex: 30 }}>
            <div className="hero-float-card-3 bg-stitch-ink-dark text-white rounded-xl p-4 px-5 shadow-lg select-none border border-stitch-ink-dark2-dark">
              <div className="text-[11px] text-white/50 mb-1 tracking-wider uppercase">DELIVERY</div>
              <div className="text-[15px] font-semibold text-stitch-gold-light">
                Pay After Delivery 📦
              </div>
              <div className="text-[11px] text-white/50 mt-0.5">
                Zero upfront cost
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* STATS BAR */}

      <div className="bg-stitch-ink-dark py-8 px-8 md:px-16 border-y border-stitch-ink-dark2-dark text-white">
        <div className="max-w-[1400px] mx-auto flex flex-wrap justify-center gap-12 md:gap-20">
          {[
            { class: "stat-counter-4", valVal: "0K+", label: "Orders Completed" },
            { class: "stat-counter-5", valVal: "0+", label: "Expert Tailors" },
            { class: "stat-counter-6", valVal: "0+", label: "Cities Active" },
            { class: "stat-counter-7", valVal: "0★", label: "Customer Rating" },
            { class: "stat-counter-8", valVal: "0hr", label: "Avg Delivery" },
          ].map((stat, i) => (
            <div key={i} className="text-center min-w-[100px]">
              <div className={`${stat.class} font-heading text-3xl md:text-4xl font-semibold text-stitch-gold leading-none`}>
                {stat.valVal}
              </div>
              <div className="text-[10px] text-white/40 mt-1.5 uppercase tracking-wider select-none">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HOW IT WORKS */}
      <div className="px-8 md:px-16 py-20 md:py-24 max-w-[1400px] mx-auto">
        <div className="text-center mb-16">
          <AnimatedContainer type="fade-up" delay={50}>
            <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-3">
              Simple Process
            </div>
          </AnimatedContainer>
          <AnimatedContainer type="fade-up" delay={150}>
            <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-4 text-stitch-ink">
              How StitchIT Works
            </h2>
          </AnimatedContainer>
          <AnimatedContainer type="fade-up" delay={250}>
            <p className="text-base text-stitch-muted max-w-[520px] mx-auto leading-relaxed">
              From design to doorstep in 4 simple steps. No upfront payment, no
              hassle.
            </p>
          </AnimatedContainer>
        </div>

        <AnimatedContainer type="stagger-fade-up" staggerDelay={120} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: "01",
              icon: "📤",
              title: "Browse Collection",
              desc: "Explore our curated catalog of premium garments designed for every occasion.",
            },
            {
              num: "02",
              icon: "📐",
              title: "Add Measurements",
              desc: "Enter your precise measurements or select from standard size presets.",
            },
            {
              num: "03",
              icon: "✂️",
              title: "We Tailor It",
              desc: "Our expert tailors craft your garment with precision and care.",
            },
            {
              num: "04",
              icon: "📦",
              title: "Pay on Delivery",
              desc: "Receive your perfectly stitched outfit, inspect it, then pay.",
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-white/80 dark:bg-stitch-cream/5 border border-stitch-border rounded-[20px] p-8 relative overflow-hidden group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-gold-glow hover:border-stitch-gold/30 backdrop-blur-md"
            >
              <div className="font-heading text-6xl font-light text-stitch-border/60 absolute top-4 right-5 leading-none select-none group-hover:scale-105 group-hover:text-stitch-gold/20 transition-all duration-500">
                {step.num}
              </div>
              <div className="w-12 h-12 bg-stitch-cream dark:bg-stitch-cream/10 rounded-xl flex items-center justify-center text-2xl mb-5 group-hover:bg-stitch-gold-light/40 transition-colors duration-300 select-none">

                {step.icon}
              </div>
              <div className="font-heading text-xl font-medium mb-2.5 text-stitch-ink">
                {step.title}
              </div>
              <div className="text-sm text-stitch-muted leading-relaxed font-light">
                {step.desc}
              </div>
            </div>
          ))}
        </AnimatedContainer>
      </div>

      {/* FEATURED PRODUCTS */}
      {featuredProducts.length > 0 && (
        <div className="bg-stitch-cream/50 px-8 md:px-16 py-20 border-y border-stitch-border">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex justify-between items-end mb-12">
              <div>
                <AnimatedContainer type="fade-up" delay={50}>
                  <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-3">
                    Featured Collection
                  </div>
                </AnimatedContainer>
                <AnimatedContainer type="fade-up" delay={150}>
                  <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight text-stitch-ink">
                    Trending Designs
                  </h2>
                </AnimatedContainer>
              </div>
              <AnimatedContainer type="fade-in" delay={250}>
                <Link
                  href="/products"
                  className="hidden md:inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-white text-stitch-ink px-6 py-3 text-sm font-medium transition-all hover:bg-stitch-cream hover:border-stitch-ink-dark hover:-translate-y-0.5"
                >
                  View All →
                </Link>
              </AnimatedContainer>
            </div>
            
            <AnimatedContainer type="stagger-fade-up" staggerDelay={80} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </AnimatedContainer>
          </div>
        </div>
      )}

      {/* TESTIMONIALS */}
      <div className="bg-stitch-cream/20 px-8 md:px-16 py-24 border-b border-stitch-border relative overflow-hidden">
        <div className="absolute inset-0 bg-stitch-lines pointer-events-none" />
        <div className="max-w-[850px] mx-auto relative z-10">
          <div className="text-center mb-12">
            <AnimatedContainer type="fade-up" delay={50}>
              <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-3">
                Customer Love
              </div>
            </AnimatedContainer>
            <AnimatedContainer type="fade-up" delay={150}>
              <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight text-stitch-ink">
                What Our Customers Say
              </h2>
            </AnimatedContainer>
          </div>

          <div className="relative">
            {/* Active Testimonial Card */}
            <div
              ref={testimonialCardRef}
              className="bg-white/70 dark:bg-stitch-ink-dark/65 backdrop-blur-xl border border-stitch-border rounded-[24px] p-8 md:p-12 shadow-gold-glow relative transition-colors duration-300"
            >
              {/* Large Quotes Icon */}
              <span className="absolute top-6 left-6 font-serif text-8xl text-stitch-gold/15 select-none leading-none">
                “
              </span>
              
              <div className="text-stitch-gold text-base tracking-widest mb-6 flex justify-center md:justify-start select-none">
                ★★★★★
              </div>

              <p className="font-heading text-xl md:text-2xl text-stitch-ink2 leading-relaxed mb-8 italic font-light text-center md:text-left relative z-10">
                &ldquo;{testimonials[activeTestimonial].text}&rdquo;
              </p>

              <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-6 border-t border-stitch-border/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-stitch-gold/10 border border-stitch-gold/20 flex items-center justify-center text-base font-semibold text-stitch-gold-dark select-none shadow-sm">
                    {testimonials[activeTestimonial].init}
                  </div>
                  <div className="text-center md:text-left">
                    <div className="text-base font-medium text-stitch-ink">{testimonials[activeTestimonial].name}</div>
                    <div className="text-xs text-stitch-muted mt-0.5">{testimonials[activeTestimonial].loc}</div>
                  </div>
                </div>

                {/* Navigation Buttons */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      setActiveTestimonial((prev) =>
                        prev === 0 ? testimonials.length - 1 : prev - 1
                      )
                    }
                    className="w-10 h-10 rounded-full border border-stitch-border hover:border-stitch-gold bg-white dark:bg-stitch-cream hover:bg-stitch-cream/50 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center cursor-pointer transition-all text-stitch-ink"
                    aria-label="Previous Testimonial"
                  >
                    ←
                  </button>
                  <button
                    onClick={() =>
                      setActiveTestimonial((prev) =>
                        prev === testimonials.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="w-10 h-10 rounded-full border border-stitch-border hover:border-stitch-gold bg-white dark:bg-stitch-cream hover:bg-stitch-cream/50 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center cursor-pointer transition-all text-stitch-ink"
                    aria-label="Next Testimonial"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>

            {/* Dot Indicators */}
            <div className="flex justify-center gap-2 mt-8">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTestimonial(i)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    activeTestimonial === i ? "w-6 bg-stitch-gold" : "w-2 bg-stitch-border"
                  }`}
                  aria-label={`Go to testimonial ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>


      {/* WHY STITCHIT */}
      <div className="px-8 md:px-16 py-20 max-w-[1400px] mx-auto">
        <div className="text-center mb-16">
          <AnimatedContainer type="fade-up" delay={50}>
            <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-3">
              Why Choose Us
            </div>
          </AnimatedContainer>
          <AnimatedContainer type="fade-up" delay={150}>
            <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight text-stitch-ink">
              The StitchIT Difference
            </h2>
          </AnimatedContainer>
        </div>

        <AnimatedContainer type="stagger-fade-up" staggerDelay={100} className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: "🛡️",
              title: "Pay After Delivery",
              desc: "Zero upfront payment. You pay only after receiving and inspecting your garment.",
            },
            {
              icon: "⚡",
              title: "48-Hour Turnaround",
              desc: "Express tailoring for urgent needs. Standard orders ready in 3–5 business days.",
            },
            {
              icon: "📍",
              title: "Real-Time Tracking",
              desc: "Watch your order progress from pickup to delivery with live status updates.",
            },
          ].map((f, i) => (
            <div
              key={i}
              className="p-7 border border-stitch-border rounded-[20px] bg-white/80 dark:bg-stitch-cream/5 shadow-sm hover:shadow-gold-glow hover:border-stitch-gold/30 transition-all duration-300 backdrop-blur-md"
            >

              <div className="text-3xl mb-4 select-none">{f.icon}</div>
              <div className="font-heading text-xl font-medium mb-2 text-stitch-ink">
                {f.title}
              </div>
              <div className="text-sm text-stitch-muted leading-relaxed font-light">
                {f.desc}
              </div>
            </div>
          ))}
        </AnimatedContainer>
      </div>
    </div>
  );
}
