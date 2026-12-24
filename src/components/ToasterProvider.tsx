"use client";

import { Toaster } from "react-hot-toast";

export default function ToasterProvider() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 3500,
        style: {
          background: "#0B1220",
          color: "#fff",
          fontSize: "14px",
          borderRadius: "10px",
          padding: "10px 14px",
        },
      }}
    />
  );
}
