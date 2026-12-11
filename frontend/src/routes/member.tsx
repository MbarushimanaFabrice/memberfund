import { createFileRoute } from "@tanstack/react-router";
import { MemberLayout } from "@/components/member/MemberLayout";

export const Route = createFileRoute("/member")({
  component: MemberLayout,
});
