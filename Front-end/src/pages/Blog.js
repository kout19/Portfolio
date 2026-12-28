import React, { useEffect } from "react";

const Blog = () => {
  useEffect(() => {
    const title = "Notes | Kefyalew Kindie";
    const description =
      "Notes by Kefyalew Kindie about building a portfolio and learning React.";
    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", "https://portfolio-2xsy.vercel.app/blog");
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", title);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('meta[property="og:url"]')
      ?.setAttribute("content", "https://portfolio-2xsy.vercel.app/blog");
    document
      .querySelector('meta[name="twitter:title"]')
      ?.setAttribute("content", title);
    document
      .querySelector('meta[name="twitter:description"]')
      ?.setAttribute("content", description);
  }, []);

  const posts = [
    {
      id: "1",
      title: "How i built y Portfolio",
      date: "2024-11-17",
      excerpt: "An overview of the tools and technologies I used to create this portfolio",
    },
    {
      id: "2",
      title: "Greeting started with React",
      date: "2024-11-10",
      excerpt: "A beginner-friendly guide to learning React and building your first app",
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-page items-center justify-between px-5 py-4 md:px-8">
          <a href="/" className="text-sm font-semibold tracking-tight">
            Kefyalew Kindie.
          </a>
          <a href="/" className="text-sm text-mute hover:text-ink">
            Back home
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14 md:px-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#8D8794]">
          Notes
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">Blog</h1>
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {posts.map((post) => (
            <li key={post.id} className="py-6">
              <a href={`/blog/${post.id}`}>
                <h2 className="text-2xl font-semibold tracking-tight text-ink">
                  {post.title}
                </h2>
              </a>
              <p className="mt-2 text-sm text-mute">{post.date}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#5C574F]">{post.excerpt}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
};

export default Blog;
