import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowUpRight, Mail } from "lucide-react";
import { ClipLoader } from "react-spinners";
import SectionLabel from "./SectionLabel";

const uri = process.env.REACT_APP_BACKEND_URL;

const Contact = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      const response = await fetch(`${uri}/submit-contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setSent(true);
        reset();
      } else {
        setSent(false);
        alert("There was an error submitting your form");
      }
    } catch (err) {
      console.error("Error occurred", err);
      alert("An error occurred. Please try again later");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="bg-paper">
      <div className="mx-auto max-w-page px-5 py-8 md:px-8 md:py-12">
        <div className="rounded-[28px] bg-lilac px-6 py-12 sm:px-10 md:px-14 md:py-16">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <SectionLabel index="06" label="Contact" />
              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-ink sm:text-5xl">
                Have a project in <span className="text-violet">mind?</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#5C564E] sm:text-base">
                Let’s talk about what you’d like to build, whether it’s a web
                application, an AI feature, or both.
              </p>
            </div>
            <a
              href="#contact-form"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-black"
            >
              <Mail size={16} />
              Say hello
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>

        <form
          id="contact-form"
          onSubmit={handleSubmit(onSubmit)}
          className="mx-auto mt-6 max-w-2xl rounded-[28px] border border-line bg-white p-6 shadow-card sm:p-8"
        >
          <h3 className="text-lg font-semibold tracking-tight">Send a message</h3>
          <p className="mt-1 text-sm text-mute">
            This form goes to the same inbox as before.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm text-[#4E4944]">
                Name
              </label>
              <input
                id="name"
                type="text"
                {...register("name", { required: "Name is required" })}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-violet">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm text-[#4E4944]">
                Email
              </label>
              <input
                id="email"
                type="email"
                {...register("email", { required: "Email is required" })}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-violet">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="message" className="mb-2 block text-sm text-[#4E4944]">
                Message
              </label>
              <textarea
                id="message"
                rows="5"
                {...register("message", { required: "Message is required" })}
                className="w-full resize-none rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.message && (
                <p className="mt-1 text-sm text-violet">{errors.message.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center rounded-full bg-ink py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-50"
            >
              {loading ? <ClipLoader color="#fff" size={20} /> : "Send Message"}
            </button>

            {sent && (
              <div className="rounded-2xl border border-[#DDD4F5] bg-[#F7F4FF] p-4">
                <p className="text-sm text-ink">Your message has been sent successfully.</p>
                <p className="mt-1 text-sm text-mute">I will contact you soon.</p>
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};

export default Contact;
