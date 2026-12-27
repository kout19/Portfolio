import React from "react";
import { motion } from "framer-motion";
import SectionLabel from "./SectionLabel";

const items = [
  {
    label: "Education",
    title: "BSc in Software Engineering",
    body: "Debre Markos University. Graduated 2022.",
  },
  {
    label: "Training",
    title: "AI and Data Science",
    body: "Addis Ababa University, 4 Kilo Campus. Completed October 2026.",
  },
];

const Education = () => {
  return (
    <section id="education" className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-page items-start gap-8 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
        <div>
          <SectionLabel index="05" label="Learning" />
          <h2 className="mt-4 max-w-[11ch] text-4xl font-semibold leading-[0.95] tracking-[-0.04em] sm:text-5xl">
            Education & <span className="text-violet">certifications.</span>
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item, index) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="rounded-[22px] border border-line bg-white p-6 shadow-card"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-violet">
                {item.label}
              </p>
              <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-mute">{item.body}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Education;
