import { Form } from "./ResourceManager";
import { Modal } from "./ui";
import { managerFor, useLookups } from "./helpers";

// Pop-up edit form for one record, used by the detail pages. `collection` is e.g. "menuItems".
export default function EditModal({ collection, record, open, onClose, onSaved, title }) {
  const manager = managerFor(collection);
  const { options } = useLookups(manager);
  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      {open && <Form manager={manager} record={record} options={options} onCancel={onClose} onSaved={onSaved} />}
    </Modal>
  );
}
