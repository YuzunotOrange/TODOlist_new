import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ToDoneApp } from "@/components/ToDoneApp";

export default function Home() {
  return (
    <ErrorBoundary>
      <ToDoneApp />
    </ErrorBoundary>
  );
}
