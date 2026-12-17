"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import Loader from "./Loader";

export default function ProtectedRoute({ children }) {
  const { token, loading, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If not loading and no token, redirect to login
    if (ready && !loading && !token) {
      router.replace("/login");
    }
  }, [token, loading, ready, router]);

  if (loading || !ready || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return children;
}