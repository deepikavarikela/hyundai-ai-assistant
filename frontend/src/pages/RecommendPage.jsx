import { useState } from 'react';
import { AlertCircle, CheckCircle2, Compass, Loader2 } from 'lucide-react';
import CitationList from '../components/CitationList';
import { getApiErrorMessage, vehiclesApi } from '../services/api';

const INITIAL_FORM = {
  budget: '',
  dailyUsage: '',
  familySize: '',
  fuelPreference: '',
  comfortPriorities: '',
  safetyPriorities: '',
  performanceExpectations: '',
  additionalNotes: '',
};

export default function RecommendPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await vehiclesApi.recommend(form);
      setResult(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate recommendation.'));
    } finally {
      setLoading(false);
    }
  };

  const loadSampleI20VsAura = () => {
    setForm({
      budget: 'Mid-range compact segment',
      dailyUsage: '40 km daily city commute with occasional highway trips',
      familySize: '4 adults',
      fuelPreference: 'Petrol or CNG',
      comfortPriorities: 'Good rear seat comfort and practical boot space or compact city maneuverability',
      safetyPriorities: 'Airbags, ABS, ESC, rear camera',
      performanceExpectations: 'Smooth city drivability and fuel efficiency',
      additionalNotes: 'Help me choose between Hyundai i20 and Hyundai Aura.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#172A3A]">Personalized Vehicle Recommendation</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Enter customer requirements to receive a grounded Hyundai recommendation backed by
            uploaded brochures.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSampleI20VsAura}
          className="self-start rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#002C5F] hover:border-[#007FA3]"
        >
          Load i20 vs Aura Scenario
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Requirements Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[#E5E7EB] bg-white p-6 space-y-4 lg:col-span-2"
        >
          <h2 className="text-sm font-semibold text-[#172A3A] border-b border-[#E5E7EB] pb-2.5">
            Customer Requirements
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">Budget Range</label>
            <input
              type="text"
              value={form.budget}
              onChange={handleChange('budget')}
              placeholder="e.g., 10-15 Lakhs or Compact SUV budget"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#172A3A]">Daily Usage</label>
              <input
                type="text"
                value={form.dailyUsage}
                onChange={handleChange('dailyUsage')}
                placeholder="e.g., 35 km city + weekend highway"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172A3A]">Family Size</label>
              <input
                type="text"
                value={form.familySize}
                onChange={handleChange('familySize')}
                placeholder="e.g., 5 adults or 6-7 seater"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">Fuel Preference</label>
            <select
              value={form.fuelPreference}
              onChange={handleChange('fuelPreference')}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            >
              <option value="">Any fuel type</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
              <option value="CNG">CNG</option>
              <option value="Electric">Electric</option>
              <option value="Petrol or CNG">Petrol or CNG</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">Comfort Priorities</label>
            <input
              type="text"
              value={form.comfortPriorities}
              onChange={handleChange('comfortPriorities')}
              placeholder="e.g., Ventilated seats, sunroof, rear AC vents"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">Safety Priorities</label>
            <input
              type="text"
              value={form.safetyPriorities}
              onChange={handleChange('safetyPriorities')}
              placeholder="e.g., 6 airbags, ADAS, 360 camera, ESC"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">
              Performance Expectations
            </label>
            <input
              type="text"
              value={form.performanceExpectations}
              onChange={handleChange('performanceExpectations')}
              placeholder="e.g., Turbocharged highway overtaking or smooth city drive"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A3A]">Additional Notes</label>
            <textarea
              rows={2}
              value={form.additionalNotes}
              onChange={handleChange('additionalNotes')}
              placeholder="Any specific models to consider..."
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#002C5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172A3A] disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Brochures...
              </>
            ) : (
              <>
                <Compass className="h-4 w-4" />
                Get Recommendation
              </>
            )}
          </button>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Recommendation Output */}
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-6 lg:col-span-3">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <Compass className="h-10 w-10 text-[#002C5F]/40" />
              <p className="mt-3 text-sm font-semibold text-[#172A3A]">
                Ready to Recommend a Hyundai Vehicle
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#6B7280]">
                Fill in the customer profile on the left. Gemini will evaluate your requirements
                strictly against uploaded PDF brochures without fabricating prices or specs.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-[#E5E7EB] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#007FA3]">
                  Recommended Vehicle
                </span>
                <h2 className="mt-1 text-xl font-bold text-[#002C5F]">
                  {result.recommendedVehicle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#172A3A]">{result.summary}</p>
              </div>

              {result.reasons && result.reasons.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
                    Reasons for Recommendation
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {result.reasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#172A3A]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007FA3]" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.relevantFeatures && result.relevantFeatures.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
                    Key Brochure Features
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {result.relevantFeatures.map((feat, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] px-3 py-2 text-xs text-[#172A3A]"
                      >
                        {feat}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.alternativeOption && (
                <div className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] p-3 text-xs text-[#172A3A]">
                  <span className="font-semibold text-[#002C5F]">Alternative Option: </span>
                  {result.alternativeOption}
                </div>
              )}

              {result.missingInformation && result.missingInformation.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <span className="font-semibold">Missing Brochure Information: </span>
                  {result.missingInformation.join(' ')}
                </div>
              )}

              <CitationList sources={result.sources} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
