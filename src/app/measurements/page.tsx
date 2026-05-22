import type { Metadata } from "next";
import { MeasurementsClient } from "./MeasurementsClient";

export const metadata: Metadata = {
  title: "My Measurements — StitchIT",
  description:
    "Manage your measurement profiles for perfectly tailored garments.",
};

export default function MeasurementsPage() {
  return <MeasurementsClient />;
}
