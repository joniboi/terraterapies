"use client";

import { useEffect } from "react";

export default function SoroBlog() {
  useEffect(() => {
    const container = document.getElementById("soro-blog");
    if (!container) return;

    // Clear previous render on client-side navigation
    container.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://app.trysoro.com/api/embed/3df0ed96-6dd7-47e1-8d64-820479cf67e8";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  return <div id="soro-blog" />;
}
