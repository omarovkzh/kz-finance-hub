import { notFound } from "next/navigation";

// Catches every unknown path under a locale so the localized not-found page (with the normal
// header and footer) is shown instead of a bare framework 404.
export default function CatchAllPage() {
  notFound();
}
