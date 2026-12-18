import { Camera, FileText, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { compressImage } from '../../../shared/utils/image';
import { MAX_ID_FILE_MB } from '../constants';

/**
 * Pick or take a photo of the ID proof (or choose a PDF).
 * Photos are made smaller on the phone before upload. The chosen file is kept
 * by the parent (`value` / `onChange`) and sent with the form.
 *
 * `existingFile`: when editing, the photo already saved ({ mimeType }), so we
 * can say "a photo is saved; choosing a new one replaces it".
 */
export function IdPhotoInput({ value, onChange, existingFile }) {
  const inputId = useId();
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');

  // A temporary local URL to preview the chosen photo; freed when it changes.
  const previewUrl = useMemo(
    () => (value && value.type.startsWith('image/') ? URL.createObjectURL(value) : null),
    [value],
  );
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  async function handleChange(event) {
    const picked = event.target.files?.[0];
    event.target.value = ''; // so picking the same file again still triggers a change
    if (!picked) return;

    setError('');
    if (!picked.type.startsWith('image/') && picked.type !== 'application/pdf') {
      setError('Choose a photo or a PDF');
      return;
    }
    setPreparing(true);
    const file = await compressImage(picked);
    setPreparing(false);

    if (file.size > MAX_ID_FILE_MB * 1024 * 1024) {
      setError(`This file is too large. The limit is ${MAX_ID_FILE_MB} MB.`);
      return;
    }
    onChange(file);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-slate-700">ID proof photo (optional)</p>

      {value ? (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
          {previewUrl ? (
            <img src={previewUrl} alt="Chosen ID proof" className="size-16 rounded-lg object-cover ring-1 ring-emerald-200" />
          ) : (
            <span className="grid size-16 place-items-center rounded-lg bg-white text-emerald-700 ring-1 ring-emerald-200">
              <FileText size={26} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-bold text-emerald-900">{value.name}</p>
            <p className="text-emerald-700">{Math.max(1, Math.round(value.size / 1024))} KB · ready to upload</p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove the chosen file"
            className="rounded-lg p-2.5 text-emerald-800 hover:bg-emerald-100"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="relative flex min-h-24 cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 transition hover:border-navy-900 has-focus-visible:ring-4 has-focus-visible:ring-brand-100"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy-900 text-amber-300">
            {preparing ? (
              <LoaderCircle size={22} className="animate-spin" aria-hidden="true" />
            ) : (
              <Camera size={22} aria-hidden="true" />
            )}
          </span>
          <span className="text-sm">
            <span className="block font-bold text-navy-900">
              {preparing ? 'Preparing photo…' : existingFile ? 'Replace the saved photo' : 'Take or choose a photo'}
            </span>
            <span className="block text-slate-500">
              {existingFile
                ? 'A photo is already saved. Choosing a new one replaces it.'
                : 'JPG, PNG or PDF. For Aadhaar, use the masked version.'}
            </span>
          </span>
          <input
            id={inputId}
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            onChange={handleChange}
            disabled={preparing}
          />
        </label>
      )}

      {error ? (
        <p className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck size={14} aria-hidden="true" />
          Stored privately. Only people logged in to this app can see it.
        </p>
      )}
    </div>
  );
}
