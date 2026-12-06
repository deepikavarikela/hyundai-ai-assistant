import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { documentsApi, getApiErrorMessage } from '../services/api';

const HYUNDAI_MODEL_OPTIONS = [
  '',
  'Alcazar',
  'Creta',
  'i20',
  'Aura',
  'Verna',
  'Venue',
  'Exter',
  'Tucson',
  'Ioniq 5',
  'Kona',
  'Grand i10 Nios',
];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [vehicleModel, setVehicleModel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const data = await documentsApi.list();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load documents.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a PDF brochure file to upload.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (vehicleModel.trim()) {
        formData.append('vehicleModel', vehicleModel.trim());
      }

      const res = await documentsApi.upload(formData);
      setSuccessMsg(
        `Indexed "${res.document.fileName}" (${res.document.totalPages} pages, ${res.document.totalChunks} chunks) into ChromaDB.`
      );
      setSelectedFile(null);
      setVehicleModel('');
      // Reset file input
      const inputEl = document.getElementById('brochure-file-input');
      if (inputEl) inputEl.value = '';
      await fetchDocuments();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Document upload and indexing failed.'));
      await fetchDocuments();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    setError('');
    setSuccessMsg('');
    setDeletingId(docId);
    try {
      await documentsApi.remove(docId);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
      setSuccessMsg('Brochure and its vector embeddings were deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete document.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#172A3A]">Brochure Document Management</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Upload official Hyundai PDF brochures. Each document is extracted with PyMuPDF, chunked,
          embedded via Gemini, and stored in ChromaDB.
        </p>
      </div>

      {/* Upload Card */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-sm font-semibold text-[#172A3A]">Upload New PDF Brochure</h2>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="mt-4 grid gap-4 sm:grid-cols-3 sm:items-end">
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
              PDF Brochure File
            </label>
            <input
              id="brochure-file-input"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="mt-1.5 block w-full text-xs text-[#6B7280] file:mr-3 file:rounded-md file:border file:border-[#E5E7EB] file:bg-[#F5F6F7] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#002C5F] hover:file:bg-[#E5E7EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
              Vehicle Model (Optional)
            </label>
            <select
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            >
              <option value="">Auto-detect from filename</option>
              {HYUNDAI_MODEL_OPTIONS.filter(Boolean).map((m) => (
                <option key={m} value={m}>
                  Hyundai {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#002C5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172A3A] disabled:opacity-60 transition-colors"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Extracting &amp; Indexing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload &amp; Index Brochure
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Documents Table */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#172A3A]">
            Uploaded Brochures ({documents.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#6B7280]">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="mx-auto h-8 w-8 text-[#6B7280]/50" />
            <p className="mt-2 text-sm font-medium text-[#172A3A]">No brochures uploaded</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Upload Hyundai Alcazar, Creta, i20, or Aura PDF brochures above to begin.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-xs">
              <thead className="bg-[#F5F6F7] text-[#172A3A]">
                <tr>
                  <th className="px-6 py-3 font-semibold">File Name</th>
                  <th className="px-6 py-3 font-semibold">Vehicle Model</th>
                  <th className="px-6 py-3 font-semibold">Upload Date</th>
                  <th className="px-6 py-3 font-semibold">Pages / Chunks</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {documents.map((doc) => (
                  <tr key={doc._id} className="hover:bg-[#F5F6F7]/50">
                    <td className="px-6 py-3.5 font-medium text-[#172A3A]">
                      <div>{doc.fileName}</div>
                      {doc.processingError && (
                        <div className="mt-1 text-[11px] text-red-600">{doc.processingError}</div>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-[#002C5F] font-medium">{doc.vehicleModel}</td>
                    <td className="px-6 py-3.5 text-[#6B7280]">
                      {new Date(doc.uploadDate).toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5 text-[#6B7280]">
                      {doc.totalPages || 0} pages / {doc.totalChunks || 0} chunks
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          doc.processingStatus === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : doc.processingStatus === 'failed'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {doc.processingStatus}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(doc._id)}
                        disabled={deletingId === doc._id}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === doc._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
