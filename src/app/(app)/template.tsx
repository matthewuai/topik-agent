import { PageTransition } from "@/components/motion/page-transition";

// A template re-mounts on every navigation, which replays the page enter animation.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
