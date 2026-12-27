import React from "react";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import SectionLabel from "./SectionLabel";

const projects = [
  {
    index: "01",
    kind: "Full-stack application",
    title: "School Management System",
    status: "In development",
    description:
      "A school administration app for student, teacher, class, and accountant records. React admin interface, Express API, and PostgreSQL through Prisma.",
    tech: ["React", "Node.js", "Express", "PostgreSQL", "Prisma"],
    github: "https://github.com/kout19/sms",
    liveDemo: null,
    preview: "school",
  },
  {
    index: "02",
    kind: "AI-powered application",
    title: "AI Language Translation Tool",
    description:
      "Translates text between languages through a React interface and a FastAPI service that calls Google Gemini.",
    tech: ["React", "Python", "FastAPI", "Gemini"],
    github: "https://github.com/kout19/codealpha-ai-language-translator",
    liveDemo: null,
    preview: "translate",
  },
  {
    index: "03",
    kind: "Applied machine learning",
    title: "Computer Price Prediction",
    description:
      "Estimates a laptop’s price from hardware specifications with a scikit-learn regression model, a FastAPI service, and a React interface. Built with Mihertab and Samuel.",
    tech: ["Python", "Scikit-learn", "Pandas", "FastAPI", "React"],
    github: "https://github.com/kout19/computer_price_predictor",
    liveDemo: "https://computer-price-predictor.vercel.app",
    preview: "price",
  },
  {
    index: "04",
    kind: "Full-stack application",
    title: "Book Rental System",
    description:
      "A rental platform for managing book inventory, user rentals, due dates, and return workflows.",
    tech: ["React", "Express", "MongoDB", "Stripe"],
    github: "https://github.com/kout19/Book_Rental",
    liveDemo: "https://book-rental-one.vercel.app/",
    preview: "books",
  },
];

function Preview({ type }) {
  if (type === "school") {
    return (
      <div className="flex h-44 gap-3 bg-[#E7E2F6] p-3 sm:h-48">
        <div className="hidden w-24 shrink-0 rounded-xl bg-white/80 p-2 text-[10px] text-[#6A6480] sm:block">
          <p className="mb-2 font-medium text-[#3C3654]">Campus</p>
          {["Overview", "Students", "Teachers", "Classes"].map((item) => (
            <p key={item} className="rounded-md px-1.5 py-1">
              {item}
            </p>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col rounded-xl bg-white/85 p-3">
          <p className="text-xs font-medium text-[#3C3654]">School records</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {["Students", "Teachers", "Classes"].map((label) => (
              <div key={label} className="rounded-lg border border-[#E4DFF2] bg-white px-2 py-2">
                <p className="text-[10px] text-[#8A849C]">{label}</p>
                <p className="mt-1 text-xs text-[#5C5670]">Directory</p>
              </div>
            ))}
          </div>
          <div className="mt-auto flex h-14 items-end gap-1.5 pt-3">
            {[40, 65, 48, 80, 58, 72, 50, 88].map((height, i) => (
              <span
                key={i}
                className="flex-1 rounded-sm bg-[#8B78E8]/80"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === "translate") {
    return (
      <div className="flex h-44 flex-col bg-[#2A2340] p-3 text-white sm:h-48">
        <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-white/50">
          <span>Lingua / Translate</span>
          <span className="rounded-full bg-white/10 px-2 py-1">AI translation</span>
        </div>
        <div className="grid flex-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-[#3A3158] p-3">
            <p className="text-[10px] text-white/50">English</p>
            <p className="mt-2 text-sm text-white/90">Hello, how are you today?</p>
          </div>
          <div className="rounded-xl bg-[#46386A] p-3">
            <p className="text-[10px] text-white/50">French</p>
            <p className="mt-2 text-sm text-white/70">Translation</p>
          </div>
        </div>
        <span className="mt-3 inline-flex w-fit rounded-full bg-white/10 px-3 py-1 text-[11px]">
          Translate text
        </span>
      </div>
    );
  }

  if (type === "price") {
    return (
      <div className="flex h-44 flex-col bg-[#E7F0EA] p-3 sm:h-48">
        <div className="rounded-xl bg-white/90 p-3">
          <p className="text-xs font-medium text-[#24352C]">Price estimator</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-[#5D6B63]">
            {["Processor", "Memory", "Storage", "Display"].map((field) => (
              <div key={field} className="rounded-lg border border-[#D7E4DC] bg-white px-2 py-2">
                {field}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-[#5D6B63]">Hardware specs</span>
            <span className="rounded-full bg-[#DCEBE3] px-2.5 py-1 text-[11px] text-[#245443]">
              Estimate price
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-44 flex-col bg-[#F3E6D4] p-3 sm:h-48">
      <div className="rounded-xl bg-white/80 p-3">
        <p className="text-xs font-medium text-[#3E3428]">Library</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["#C9D7C2", "Shelf"],
            ["#E4D3B0", "Title"],
            ["#D7C4E2", "Copy"],
          ].map(([color, label]) => (
            <div
              key={label}
              className="flex h-20 items-end rounded-lg p-2 text-[11px] font-medium text-[#3E3428]"
              style={{ backgroundColor: color }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const Projects = () => {
  return (
    <section id="projects" className="bg-night text-white">
      <div className="mx-auto max-w-page px-5 py-16 md:px-8 md:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionLabel index="03" label="Selected work" tone="dark" />
            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
              Featured projects<span className="text-[#B7A6FF]">.</span>
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-white/55">
            Two full-stack products and two applied AI projects.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {projects.map((project, index) => (
            <motion.article
              key={project.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: (index % 2) * 0.05 }}
              className="flex flex-col overflow-hidden rounded-[26px] bg-[#F6F3EE] text-ink"
            >
              <div className="p-2.5 pb-0">
                <div className="overflow-hidden rounded-[18px]">
                  <Preview type={project.preview} />
                </div>
              </div>
              <div className="flex flex-1 flex-col px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#8A847C]">
                  {project.index} / {project.kind}
                  {project.status ? ` · ${project.status}` : ""}
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight sm:text-[1.35rem]">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5954]">
                  {project.description}
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {project.tech.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-full border border-[#E4DFD6] bg-white px-2.5 py-1 text-[11px] text-[#4A453F]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ink hover:text-violet"
                  >
                    Project details
                    <ArrowUpRight size={15} />
                  </a>
                  {project.liveDemo && (
                    <a
                      href={project.liveDemo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#5C5678] hover:text-violet"
                    >
                      Live demo
                      <ArrowUpRight size={15} />
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-white/40">
          Project screens are illustrative layouts, not live product data.
        </p>
      </div>
    </section>
  );
};

export default Projects;
