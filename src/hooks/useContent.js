import { useEffect, useState } from "react";
import { contentApi, IS_MOCK } from "../services/api";

/*
  Gives a page the editable website content (blog posts, FAQs, gallery...) that the admin manages.
  - Test mode: reads the shared test database straight away.
  - Real mode: asks the server (GET /api/content/{name}); until it answers, the built-in sample `fallback` is shown.
  `name` is a collection name from API_CONTRACT.md section 24 (e.g. "posts", "faqs").
*/
export default function useContent(name, fallback = []) {
  const [items, setItems] = useState(() => (IS_MOCK ? contentApi.readNow(name) : fallback));

  useEffect(() => {
    if (IS_MOCK) return undefined;
    let live = true;
    contentApi
      .get(name)
      .then((data) => live && Array.isArray(data.items) && setItems(data.items))
      .catch(() => {
        // keep the sample content if the server can't be reached
      });
    return () => {
      live = false;
    };
  }, [name]);

  return items;
}
