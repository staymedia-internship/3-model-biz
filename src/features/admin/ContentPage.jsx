import { Navigate, useParams } from "react-router-dom";
import ResourceManager from "./ResourceManager";
import { SECTIONS } from "./resources";

// One management screen for any section described in resources.js (menu, rooms, events, blog...).
export default function ContentPage() {
  const { section } = useParams();
  const config = SECTIONS[section];
  if (!config) return <Navigate to="/admin" replace />;
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-brand">{config.group}</p>
        <h1 className="font-heading text-2xl font-bold text-ink">{config.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-gray-600">{config.intro}</p>
      </div>
      {config.managers.map((manager) => <ResourceManager key={`${section}-${manager.collection}`} manager={manager} />)}
    </div>
  );
}
