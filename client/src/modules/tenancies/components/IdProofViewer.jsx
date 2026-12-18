import { ExternalLink, FileText, LoaderCircle } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { useIdProofFile } from '../queries';

/**
 * Shows the private ID photo. It is downloaded with the login token (a plain
 * <img src="/api/..."> can't send one), then shown from a temporary local
 * URL that is freed when the viewer closes.
 */
export function IdProofViewer({ open, onClose, tenant }) {
  const file = tenant.idProof?.file;
  const query = useIdProofFile(tenant._id, file?.uploadedAt, open && Boolean(file));

  const url = useMemo(() => (open && query.data ? URL.createObjectURL(query.data) : null), [open, query.data]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const isPdf = file?.mimeType === 'application/pdf';

  return (
    <Modal open={open} onClose={onClose} title="ID proof" description={`${tenant.name}`}>
      {query.isPending && (
        <div className="grid h-60 place-items-center text-slate-400">
          <LoaderCircle size={28} className="animate-spin" aria-label="Loading" />
        </div>
      )}
      <ErrorBox error={query.error} />

      {url && !isPdf && (
        <img src={url} alt={`ID proof of ${tenant.name}`} className="max-h-[65dvh] w-full rounded-xl bg-slate-100 object-contain" />
      )}
      {url && isPdf && (
        <div className="flex flex-col items-center gap-4 rounded-xl bg-slate-50 py-10 ring-1 ring-slate-200">
          <FileText size={40} className="text-slate-400" aria-hidden="true" />
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-navy-900 px-5 font-bold text-white hover:bg-navy-950"
          >
            Open the PDF
            <ExternalLink size={18} aria-hidden="true" />
          </a>
        </div>
      )}
    </Modal>
  );
}
