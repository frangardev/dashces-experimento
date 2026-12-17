import type { Metadata } from "next";
import { PaginaPipeline } from "@/components/pipeline/PaginaPipeline";

export const metadata: Metadata = {
  title: "Pipeline · CRM",
};

export default function Page() {
  return <PaginaPipeline />;
}
