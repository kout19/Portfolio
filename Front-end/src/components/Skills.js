import React from "react";
import { Code2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import SectionLabel from "./SectionLabel";

const pillars = [
  {
    index: "/01",
    title: "Full-Stack Development",
    icon: Code2,
    body: "From the first interface to the last database query. I build complete web applications with thoughtful UX, reliable APIs, and data models that grow with the product.",
    tags: ["React", "JavaScript", "Node.js", "Express", "PostgreSQL", "MongoDB"],
  },
  {
    index: "/02",
    title: "AI Engineering",
    icon: Sparkles,
    body: "From a model experiment to a feature people can use. I build AI services around clear inputs, useful outputs, and applications that are easy to work with.",
    tags: ["Python", "FastAPI", "Scikit-learn", "Pandas", "Gemini"],
  },
];

const Skills = () => {
  return (
    <section id="expertise" className="bg-paper">
      <div id="skills" className="mx-auto max-w-page px-5 pb-16 md:px-8 md:pb-24">
        <SectionLabel index="02" label="Expertise" />
        <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-ink sm:text-5xl">
          What I build<span className="text-violet">.</span>
        </h2>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {pillars.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                className="rounded-[22px] border border-line bg-white p-6 shadow-card sm:p-7"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3EEFF] text-violet">
                    <Icon size={18} />
                  </span>
                  <span className="text-xs tracking-[0.14em] text-[#A39C94]">
                    {pillar.index}
                  </span>
                </div>
                <h3 className="mt-8 text-xl font-semibold tracking-tight text-ink">
                  {pillar.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-mute sm:text-[15px]">
                  {pillar.body}
                </p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {pillar.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full border border-line bg-paper px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E4944]"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Skills;
