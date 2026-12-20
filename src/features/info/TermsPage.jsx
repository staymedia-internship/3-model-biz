import LegalPage from "./LegalPage";
import useContent from "../../hooks/useContent";
import { parsePage } from "../../utils/content";

export default function Terms() {
  const content = parsePage(useContent("pages").find((page) => page.id === "terms"));
  return content ? <LegalPage content={content} path="/terms" /> : null;
}
