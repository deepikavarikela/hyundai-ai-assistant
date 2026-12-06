import { useEffect, useState } from 'react';
import { AlertCircle, GitCompare, Loader2 } from 'lucide-react';
import CitationList from '../components/CitationList';
import { documentsApi, getApiErrorMessage, vehiclesApi } from '../services/api';

const PRESET_COMPARISONS = [
  { label: 'Alcazar vs Creta', v1: 'Hyundai Alcazar', v2: 'Hyundai Creta' },
  { label: 'Alcazar Prestige vs Signature', v1: 'Alcazar Prestige', v2: 'Alcazar Signature' },
  { label: 'i20 vs Aura', v1: 'Hyundai i20', v2: 'Hyundai Aura' },
];

export default function ComparePage() {
  const [vehicle1, setVehicle1] = useState('Hyundai Alcazar');
  const [vehicle2, setVehicle2] = useState('Hyundai Creta');
  const [uploadedModels, setUploadedModels] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    documentsApi
      .list()
      .then((data) => {
        const models = Array.from(
          new Set(
            (data.documents || [])
              .filter((d) => d.processingStatus === 'completed' && d.vehicleModel)
              .map((d) => d.vehicleModel)
          )
        );
        setUploadedModels(models);
      })
      .catch(() => {});
  }, []);

  const runComparison = async (v1, v2) => {
    setError('');
    setLoading(true);
    try {
      const data = await vehiclesApi.compare({ vehicle1: v1, vehicle2: v2 });
      setResult(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to compare vehicles.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!vehicle1.trim() || !vehicle2.trim()) {
      setError('Please enter both vehicles or variants to compare.');
      return;
    }
    runComparison(vehicle1, vehicle2);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#172A3A]">Vehicle &amp; Variant Comparison</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Compare two Hyundai models or variants side-by-side using RAG retrieval across your
          uploaded PDF brochures.
        </p>
      </div>

      {/* Comparison Form */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6B7280]">Quick Presets:</span>
          {PRESET_COMPARISONS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setVehicle1(preset.v1);
                setVehicle2(preset.v2);
              }}
              className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] px-2.5 py-1 text-xs font-medium text-[#002C5F] hover:border-[#007FA3] transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {uploadedModels.length > 0 && (
          <p className="mb-4 text-xs text-[#6B7280]">
            Indexed brochure models in your library:{' '}
            <span className="font-medium text-[#002C5F]">{uploadedModels.join(', ')}</span>
          </p>
        )}

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
              Vehicle / Variant 1
            </label>
            <input
              type="text"
              required
              value={vehicle1}
              onChange={(e) => setVehicle1(e.target.value)}
              placeholder="e.g., Hyundai Alcazar or Alcazar Prestige"
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
              Vehicle / Variant 2
            </label>
            <input
              type="text"
              required
              value={vehicle2}
              onChange={(e) => setVehicle2(e.target.value)}
              placeholder="e.g., Hyundai Creta or Alcazar Signature"
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#002C5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172A3A] disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Comparing Brochures...
                </>
              ) : (
                <>
                  <GitCompare className="h-4 w-4" />
                  Run RAG Comparison
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Comparison Results Table */}
      {result && (
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-6 space-y-4">
          <div className="border-b border-[#E5E7EB] pb-3">
            <h2 className="text-base font-semibold text-[#172A3A]">
              {result.vehicle1} vs {result.vehicle2}
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">{result.summary}</p>
          </div>

          <div className="overflow-x-auto rounded-md border border-[#E5E7EB]">
            <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-xs">
              <thead className="bg-[#172A3A] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold w-44">Category</th>
                  <th className="px-4 py-3 font-semibold">{result.vehicle1}</th>
                  <th className="px-4 py-3 font-semibold">{result.vehicle2}</th>
                  <th className="px-4 py-3 font-semibold">Reference / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {(result.rows || []).map((row, idx) => (
                  <tr key={row.category || idx} className={idx % 2 === 1 ? 'bg-[#F5F6F7]' : 'bg-white'}>
                    <td className="px-4 py-3 font-semibold text-[#002C5F] align-top">
                      {row.category}
                    </td>
                    <td className="px-4 py-3 text-[#172A3A] align-top whitespace-pre-line">
                      {row.vehicle1Value}
                    </td>
                    <td className="px-4 py-3 text-[#172A3A] align-top whitespace-pre-line">
                      {row.vehicle2Value}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280] align-top">{row.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.missingInformation && result.missingInformation.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <span className="font-semibold">Unavailable Information: </span>
              {result.missingInformation.join(' ')}
            </div>
          )}

          <CitationList sources={result.sources} />
        </section>
      )}
    </div>
  );
}
