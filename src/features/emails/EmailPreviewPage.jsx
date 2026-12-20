import { useState } from "react";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import PageHeader from "../../components/PageHeader";
import Button from "../../components/Button";
import { clearMockData, readOutbox } from "../../services/mockBookings";
import { EMAIL_TEMPLATES, SAMPLE_BOOKING, SAMPLE_USER } from "./templates";

// TEST-ONLY page (exists only in mock mode): see every confirmation e-mail, and the e-mails your test bookings "sent".
export default function EmailPreviewPage() {
  const [templateId, setTemplateId] = useState(EMAIL_TEMPLATES[0].id);
  const [outbox, setOutbox] = useState(readOutbox);
  const [openId, setOpenId] = useState(null);

  const template = EMAIL_TEMPLATES.find((entry) => entry.id === templateId);
  const preview = template.build({ user: SAMPLE_USER, booking: SAMPLE_BOOKING });
  const opened = outbox.find((mail) => mail.id === openId);

  return (
    <SiteLayout>
      <Seo title="E-mail preview" path="/dev/emails" noindex />
      <PageHeader eyebrow="Testing" title="E-mail preview" subtitle="Test mode only. The real emails are sent by the backend using this same wording." />
      <section className="bg-sand pb-20">
        <div className="container-x grid gap-8 lg:grid-cols-[18rem_1fr]">
          <aside>
            <h2 className="text-sm font-bold uppercase tracking-widest text-accent">Templates</h2>
            <ul className="mt-3 space-y-2">
              {EMAIL_TEMPLATES.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => { setTemplateId(entry.id); setOpenId(null); }}
                    aria-pressed={templateId === entry.id && !openId}
                    className={`w-full rounded-xl px-4 py-3 text-left text-sm transition ${templateId === entry.id && !openId ? "bg-brand text-white" : "bg-white text-ink hover:bg-brand/10"}`}
                  >
                    {entry.label}
                  </button>
                </li>
              ))}
            </ul>

            <h2 className="mt-8 text-sm font-bold uppercase tracking-widest text-accent">Sent in this browser ({outbox.length})</h2>
            {outbox.length === 0 && <p className="mt-3 text-xs text-gray-500">Register, book or pay while testing and the emails appear here.</p>}
            <ul className="mt-3 space-y-2">
              {outbox.map((mail) => (
                <li key={mail.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(mail.id)}
                    aria-pressed={openId === mail.id}
                    className={`w-full rounded-xl px-4 py-3 text-left text-xs transition ${openId === mail.id ? "bg-brand text-white" : "bg-white text-ink hover:bg-brand/10"}`}
                  >
                    <b className="block">{mail.subject}</b>
                    <span className="opacity-70">to {mail.to}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              fullWidth={false}
              className="mt-6 rounded-full"
              onClick={() => { clearMockData(); setOutbox([]); setOpenId(null); }}
            >
              Reset test bookings and emails
            </Button>
          </aside>

          <div>
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              {opened ? (
                <p className="text-sm"><b>To:</b> {opened.to}<br /><b>Subject:</b> {opened.subject}</p>
              ) : (
                <p className="text-sm"><b>Subject:</b> {preview.subject}<br /><b>Sent when:</b> {template.when}</p>
              )}
            </div>
            <iframe
              title="E-mail preview"
              srcDoc={opened ? opened.html : preview.html}
              sandbox=""
              className="mt-4 h-[44rem] w-full rounded-2xl border-0 bg-white shadow-sm"
            />
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
