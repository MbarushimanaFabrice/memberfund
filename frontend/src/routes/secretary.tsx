import { createFileRoute } from "@tanstack/react-router";
import { SecretaryLayout } from "@/components/secretary/SecretaryLayout";

export const Route = createFileRoute("/secretary")({
  component: SecretaryLayout,
});
