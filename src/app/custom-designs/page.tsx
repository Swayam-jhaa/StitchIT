import { CustomDesignsClient } from "./CustomDesignsClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Custom Designs | StitchIT",
  description: "Upload your custom sketch, choose premium fabrics, and design your perfect fit.",
};

export default function CustomDesignsPage() {
  return <CustomDesignsClient />;
}
