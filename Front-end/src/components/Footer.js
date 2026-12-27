import React from "react";

const Footer = () => {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto flex max-w-page flex-col items-start justify-between gap-4 px-5 py-8 text-sm text-mute sm:flex-row sm:items-center md:px-8">
        <p>
          © {new Date().getFullYear()}{" "}
          <span className="text-ink">Kefyalew Kindie</span>. All rights reserved.
        </p>
        <a
          href="https://github.com/kout19"
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink transition hover:text-violet"
        >
          GitHub
        </a>
      </div>
    </footer>
  );
};

export default Footer;
