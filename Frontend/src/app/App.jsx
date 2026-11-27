import React from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import Providers from "./providers";
import ScrollAnimations from "../components/layout/ScrollAnimations";

export default function App() {
  return (
    <Providers>
      <ScrollAnimations />
      <RouterProvider router={router} />
    </Providers>
  );
}
