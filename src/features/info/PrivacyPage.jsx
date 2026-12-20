import LegalPage from "./LegalPage";
import useContent from "../../hooks/useContent";
import { parsePage } from "../../utils/content";

export default function Privacy() {
  const content = parsePage(useContent("pages").find((page) => page.id === "privacy"));
  return content ? <LegalPage content={content} path="/privacy" /> : null;
}
