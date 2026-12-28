import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowUpRight, Mail } from "lucide-react";
import { ClipLoader } from "react-spinners";
import SectionLabel from "./SectionLabel";
import api, { API_BASE_URL } from "../services/api";

const Contact = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const submissionInFlight = useRef(false);

  const onSubmit = async (data) => {
    if (submissionInFlight.current) return;
    submissionInFlight.current = true;
    setSent(false);
    setSubmitError("");
    setLoading(true);

    try {
      await api.post("/submit-contact", data);
      setSent(true);
      reset();
    } catch (error) {
      const responseData = error.response?.data;
      const serverMessage = Array.isArray(responseData?.errors)
        ? responseData.errors.join(". ")
        : responseData?.error || responseData?.message || responseData?.detail;
      const requestUrl = API_BASE_URL
        ? `${API_BASE_URL.replace(/\/$/, "")}/submit-contact`
        : null;

      console.error("Contact form POST failed", {
        url: requestUrl,
        status: error.response?.status || null,
        message: serverMessage || error.message,
      });

      setSubmitError(
        serverMessage ||
          (process.env.NODE_ENV === "development"
            ? `Contact request failed${error.response ? ` (HTTP ${error.response.status})` : ""}: ${error.message}${requestUrl ? ` — ${requestUrl}` : ""}`
            : "Unable to send your message. Check your connection and try again."),
      );
    } finally {
      submissionInFlight.current = false;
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
          <h3 className="text-lg font-semibold tracking-tight">
            Send a message
          </h3>
          <p className="mt-1 text-sm text-mute">
            I will get back to you as soon as possible. Please provide your
            name, email, and a brief description of your project or inquiry.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm text-[#4E4944]"
              >
                Name
              </label>
              <input
                id="name"
                type="text"
                maxLength="50"
                {...register("name", {
                  required: "Name is required",
                  minLength: {
                    value: 3,
                    message: "Name must be at least 3 characters",
                  },
                  maxLength: {
                    value: 50,
                    message: "Name cannot exceed 50 characters",
                  },
                })}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-violet">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm text-[#4E4944]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                maxLength="254"
                {...register("email", {
                  required: "Email is required",
                  maxLength: {
                    value: 254,
                    message: "Email address is too long",
                  },
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Enter a valid email address",
                  },
                })}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-violet">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="message"
                className="mb-2 block text-sm text-[#4E4944]"
              >
                Message
              </label>
              <textarea
                id="message"
                rows="5"
                maxLength="500"
                {...register("message", {
                  required: "Message is required",
                  minLength: {
                    value: 4,
                    message: "Message must be at least 4 characters",
                  },
                  maxLength: {
                    value: 500,
                    message: "Message cannot exceed 500 characters",
                  },
                })}
                className="w-full resize-none rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-violet"
              />
              {errors.message && (
                <p className="mt-1 text-sm text-violet">
                  {errors.message.message}
                </p>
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
                <p className="text-sm text-ink">
                  Your message has been sent successfully.
                </p>
                <p className="mt-1 text-sm text-mute">
                  I will contact you soon.
                </p>
              </div>
            )}
            {submitError && (
              <p className="text-sm text-violet" role="alert">
                {submitError}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};

export default Contact;
