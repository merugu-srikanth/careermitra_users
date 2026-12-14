"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { PUBLIC_API_BASE_URL } from "@/utils/api";

const BlogContext = createContext(null);

const getPrimaryCategory = (blog) =>
  blog?.categories?.[0]?.name || blog?.category || 'General';

const getAuthorName = (blog) =>
  blog?.author?.author_name || blog?.author_name || 'Career Mitra';

const getAuthorId = (blog) =>
  blog?.author?._id || blog?.author_id || blog?.authorId || '';

const normalizeBlog = (blog) => ({
  ...blog,
  primaryCategory: getPrimaryCategory(blog),
  authorDisplayName: getAuthorName(blog),
  authorId: getAuthorId(blog),
  authorAvatar: blog?.author?.avatar_url || null,
});

export function BlogProvider({ children }) {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${PUBLIC_API_BASE_URL}/blogs?page=1&limit=500`);
      const data = await res.json();
      const d = data.data || data;
      const allBlogs = (d.articles || []).map(normalizeBlog);
      setBlogs(allBlogs);
    } catch (err) {
      console.error("Failed to fetch blogs in BlogContext:", err);
      setError("Unable to connect to the articles database.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch only once some component on the page actually uses this data
  // (via useBlogs()), instead of on every page of the site from the root layout.
  const [requested, setRequested] = useState(false);
  const request = useCallback(() => setRequested(true), []);
  useEffect(() => {
    if (requested) fetchBlogs();
  }, [requested]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <BlogContext.Provider value={{ blogs, loading, error, refreshBlogs: fetchBlogs, request }}>
      {children}
    </BlogContext.Provider>
  );
}

// `enabled: false` lets an always-mounted component (e.g. the search modal)
// subscribe without downloading the blogs until it is actually used.
export function useBlogs({ enabled = true } = {}) {
  const context = useContext(BlogContext);
  const request = context?.request;
  useEffect(() => {
    if (enabled) request?.();
  }, [request, enabled]);
  if (!context) {
    throw new Error("useBlogs must be used within a BlogProvider");
  }
  return context;
}
