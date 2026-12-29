import React from "react";
import Header from "../components/Header";
import Hero from "../components/Hero";
import About from "../components/about";
import Skills from "../components/Skills";
import Projects from "../components/Projects";
import Experience from "../components/Experience";
import Education from "../components/Education";
import Contact from "../components/ContactForm";
import Footer from "../components/Footer";
import Chatbot from "../chatbot/Chatbot";

const Home = () => {
  return (
    <>
      <Header />
      <Hero />
      <About />
      <Skills />
      <Projects />
      <Experience />
      <Education />
      <Contact />
      <Footer />
      <Chatbot />
    </>
  );
};

export default Home;
