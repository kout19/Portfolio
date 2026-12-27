import React from "react";
import { motion } from "framer-motion";
import SectionLabel from "./SectionLabel";

const roles = [
  {
    category: "Teaching",
    title: "Instructor",
    place: "Nefas Mewucha Poly Technique College",
    meta: "Full-time · 2022–2024",
    body: "Taught Web Development and Database Administration.",
  },
  {
    category: "Teaching",
    title: "Instructor",
    place: "Fasil College",
    meta: "Part-time · 2022–2024",
    body: "Taught Web Development and Database Administration.",
  },
];

const Experience = () => {
  return (
    <section id="experience" className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-page gap-10 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div>
          <SectionLabel index="04" label="Experience" />
          <h2 className="mt-4 max-w-[8ch] text-4xl font-semibold leading-[0.95] tracking-[-0.04em] sm:text-5xl">
            Building & <span className="text-violet">teaching.</span>
          </h2>
        </div>

        <ol className="relative border-l border-line pl-7">
          {roles.map((role, index) => (
            <motion.li
              key={role.place}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="relative pb-10 last:pb-0"
            >
              <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-violet ring-4 ring-paper" />
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-violet">
                {role.category}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">{role.title}</h3>
              <p className="mt-1 text-sm text-ink">
                {role.place}
                <span className="text-mute"> · {role.meta}</span>
              </p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-mute sm:text-[15px]">
                {role.body}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default Experience;
