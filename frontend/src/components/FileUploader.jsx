import { useRef, useState } from 'react';
import { FileText, FileUp, X } from 'lucide-react';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileUploader({ files, onChange, accept, hint, error, multiple = true }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList) => {
    const incoming = Array.from(fileList);
    const merged = multiple ? [...files, ...incoming] : incoming.slice(0, 1);
    const unique = merged.filter(
      (file, index, list) =>
        list.findIndex((item) => item.name === file.name && item.size === file.size) === index,
    );
    onChange(unique);
  };

  return (
    <div>
      <div
        className={`rounded-xl border border-dashed px-4 py-7 text-center transition-all duration-200 ${
          dragging
            ? 'border-blue-400 bg-blue-50/60'
            : error
              ? 'border-rose-300 bg-rose-50/40'
              : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/40'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
      >
        <FileUp
          size={22}
          className={`mx-auto mb-2 transition-colors duration-200 ${dragging ? 'text-blue-500' : 'text-slate-400'}`}
        />
        <p className="text-sm text-slate-700">
          Drop files here or{' '}
          <button
            type="button"
            className="font-semibold text-blue-700 hover:underline"
            onClick={() => inputRef.current?.click()}
          >
            browse
          </button>
        </p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}
      {files.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {files.map((file) => (
            <li
              key={`${file.name}-${file.size}`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs transition hover:border-slate-300"
            >
              <FileText size={15} className="shrink-0 text-blue-600" />
              <span className="min-w-0 flex-1 truncate text-slate-700">{file.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-slate-400">
                {formatBytes(file.size)}
              </span>
              <button
                type="button"
                className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                onClick={() => onChange(files.filter((item) => item !== file))}
                aria-label={`Remove ${file.name}`}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
