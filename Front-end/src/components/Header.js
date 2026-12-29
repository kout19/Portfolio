import React, { useEffect, useState } from "react";
import { ArrowUpRight, Download, Menu, X } from "lucide-react";
import { PUBLIC_RESUME_DOWNLOAD_URL } from "../services/api";
const RESUME_FILENAME = "Kefyalew_Kindie_Resume.pdf";

const links = [
  { id: "about", label: "About" },
  { id: "expertise", label: "Expertise" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Learning" },
];

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeAnd = (section) => {
    setActiveSection(section);
    setIsMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        isScrolled
          ? "border-line bg-paper/90 backdrop-blur-md"
          : "border-line/80 bg-paper"
      }`}
    >
      <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <a href="#hero" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-[11px] font-semibold tracking-wide text-white">
            KK
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight">
            Kefyalew Kindie.
          </span>
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={() => setActiveSection(link.id)}
              className={`text-sm transition-colors ${
                activeSection === link.id
                  ? "text-ink"
                  : "text-[#5F5A55] hover:text-ink"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <a
            href={PUBLIC_RESUME_DOWNLOAD_URL}
            download={RESUME_FILENAME}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-[#5F5A55] transition hover:text-ink"
          >
            Download Resume
            <Download size={15} />
          </a>
          <a
            href="#contact"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition hover:border-[#d4cdc3]"
          >
            Let’s talk
            <ArrowUpRight size={15} />
          </a>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink lg:hidden"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {isMenuOpen && (
        <nav
          className="border-t border-line bg-paper px-5 py-4 lg:hidden"
          aria-label="Mobile"
        >
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={() => closeAnd(link.id)}
                  className="block py-3 text-base text-ink"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="mt-2 flex flex-col gap-2 sm:flex-row">
              <a
                href="#contact"
                onClick={() => setIsMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white"
              >
                Let’s talk
                <ArrowUpRight size={15} />
              </a>
              <a
                href={PUBLIC_RESUME_DOWNLOAD_URL}
                download={RESUME_FILENAME}
                onClick={() => setIsMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium"
              >
                Download Resume
                <Download size={15} />
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
};

export default Header;
