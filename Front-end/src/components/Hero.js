import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import avatar from "../assets/images/avater.png";

const Hero = () => {
  return (
    <section id="hero" className="bg-paper">
      <div className="mx-auto grid max-w-page items-center gap-12 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(280px,0.85fr)] lg:gap-16 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          <p className="mb-6 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-violet">
            <span className="h-1.5 w-1.5 rounded-full bg-violet" />
            Kefyalew Kindie · Full-stack and AI engineer
          </p>

          <h1 className="max-w-[12ch] text-[3.15rem] font-semibold leading-[0.92] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.6rem]">
            Full-Stack
            <br />
            Developer
            <br />
            <span className="text-violet">& AI Engineer.</span>
          </h1>

          <p className="mt-7 max-w-md text-base leading-relaxed text-mute sm:text-[17px]">
            I build full-stack web applications with React and Node.js, and
            Python and FastAPI services for practical AI and machine-learning
            features.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#projects"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-black"
            >
              View Projects
              <ArrowRight size={16} />
            </a>
            <a
              href="https://github.com/kout19"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm font-medium text-ink transition hover:border-[#d4cdc3]"
            >
              GitHub
              <ArrowUpRight size={16} />
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: "easeOut" }}
          className="relative mx-auto w-full max-w-[420px]"
        >
          <div className="relative rounded-[28px] border border-line bg-white p-3 shadow-card">
            <div className="relative overflow-hidden rounded-[22px] bg-[#F3EEF8]">
              <span className="absolute left-3 top-3 h-4 w-4 border-l border-t border-violet/70" />
              <span className="absolute right-3 top-3 h-4 w-4 border-r border-t border-violet/70" />
              <span className="absolute bottom-3 left-3 h-4 w-4 border-b border-l border-violet/70" />
              <span className="absolute bottom-3 right-3 h-4 w-4 border-b border-r border-violet/70" />
              <img
                src={avatar}
                alt="Portrait of Kefyalew Kindie"
                className="aspect-[5/4] w-full object-contain object-center"
              />
            </div>

            <span className="absolute left-0 top-1/2 hidden -translate-x-1/3 -translate-y-1/2 items-center gap-1.5 rounded-full border border-[#E4DDF8] bg-white px-3 py-1.5 text-xs font-medium text-[#4C4670] shadow-sm sm:inline-flex">
              <span className="text-violet">⌘</span>
              Full-Stack
            </span>
            <span className="absolute bottom-16 right-0 hidden translate-x-2 items-center gap-1.5 rounded-full bg-[#2A2433] px-3 py-1.5 text-xs font-medium text-white shadow-sm sm:inline-flex">
              <span className="text-[#C4B5FD]">✦</span>
              Applied AI
            </span>

            <div className="flex items-center justify-between px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#8A847C]">
              <span>Kefyalew Kindie</span>
              <span>Fig. 01</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
