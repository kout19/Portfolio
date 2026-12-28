import React from "react";
import { motion } from "framer-motion";
import SectionLabel from "./SectionLabel";

const About = () => {
  return (
    <section id="about" className="border-t border-line bg-paper">
      <div className="mx-auto max-w-page px-5 py-16 md:px-8 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="grid items-start gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10"
        >
          <SectionLabel index="01" label="About me" />
          <p className="max-w-3xl text-lg leading-relaxed text-[#5C574F] sm:text-xl sm:leading-relaxed">
            <span className="font-semibold text-ink">
              I work across full-stack web development and AI engineering,
            </span>{" "}
            building React and Node.js applications alongside Python and
            FastAPI services. My projects include AI-powered web applications
            and practical machine-learning tools, designed around the problem
            they need to solve.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default About;
