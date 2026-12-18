import type { Metadata } from "next";
import { Marco } from "@/components/marco";
import { VistaPipeline } from "@/components/vista-pipeline";

export const metadata: Metadata = {
  title: "Pipeline · CRM",
};

export default function Page() {
  return (
    <Marco actual="pipeline">
      <VistaPipeline />
    </Marco>
  );
}
