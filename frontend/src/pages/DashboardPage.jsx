import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  GitCompare,
  MessageSquare,
  Upload,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { chatApi, documentsApi, getApiErrorMessage } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [docRes, convRes] = await Promise.all([
          documentsApi.list(),
          chatApi.listConversations(),
        ]);
        if (!active) return;
        setDocuments(docRes.documents || []);
        setConversations(convRes.conversations || []);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const totalBrochures = documents.length;
  const processedBrochures = documents.filter((d) => d.processingStatus === 'completed').length;
  const totalConversations = conversations.length;
  const recentBrochures = documents.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#007FA3]">
              Consultant Workspace
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#172A3A]">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Manage Hyundai PDF brochures, consult with Gemini RAG, and generate verified vehicle
              comparisons.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 rounded-md bg-[#002C5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172A3A] transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              Open AI Assistant
            </Link>
            <Link
              to="/compare"
              className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#172A3A] hover:border-[#007FA3] hover:text-[#002C5F] transition-colors"
            >
              <GitCompare className="h-4 w-4" />
              Compare Vehicles
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Database Statistics */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Total Uploaded Brochures
            </span>
            <FileText className="h-4 w-4 text-[#002C5F]" />
          </div>
          <div className="mt-3 text-2xl font-bold text-[#172A3A]">
            {loading ? '—' : totalBrochures}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">PDF files registered in your library</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Processed Documents
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#007FA3]" />
          </div>
          <div className="mt-3 text-2xl font-bold text-[#172A3A]">
            {loading ? '—' : processedBrochures}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">Indexed in ChromaDB for RAG retrieval</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Total Conversations
            </span>
            <MessageSquare className="h-4 w-4 text-[#002C5F]" />
          </div>
          <div className="mt-3 text-2xl font-bold text-[#172A3A]">
            {loading ? '—' : totalConversations}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">Saved AI consultation threads</p>
        </div>
      </section>

      {/* Quick Access & Recently Uploaded */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recently Uploaded Brochures */}
        <section className="lg:col-span-2 rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <h2 className="text-sm font-semibold text-[#172A3A]">Recently Uploaded Brochures</h2>
            <Link
              to="/documents"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#007FA3] hover:underline"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-[#6B7280]">Loading brochures...</div>
          ) : recentBrochures.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-[#172A3A]">No brochures uploaded yet</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Upload Hyundai PDF brochures (e.g., Alcazar, Creta, i20, Aura) to enable RAG.
              </p>
              <Link
                to="/documents"
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#002C5F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172A3A]"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Brochure
              </Link>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[#E5E7EB]">
              {recentBrochures.map((doc) => (
                <div key={doc._id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#172A3A]">{doc.fileName}</p>
                    <p className="text-xs text-[#6B7280]">
                      Model: <span className="font-medium text-[#002C5F]">{doc.vehicleModel}</span>{' '}
                      &bull; {new Date(doc.uploadDate).toLocaleDateString()} &bull; {doc.totalChunks}{' '}
                      chunks
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      doc.processingStatus === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : doc.processingStatus === 'failed'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {doc.processingStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-3">
          <h2 className="border-b border-[#E5E7EB] pb-3 text-sm font-semibold text-[#172A3A]">
            Quick Workflows
          </h2>

          <Link
            to="/documents"
            className="flex items-start gap-3 rounded-md border border-[#E5E7EB] p-3 hover:border-[#007FA3] transition-colors"
          >
            <Upload className="mt-0.5 h-4 w-4 shrink-0 text-[#002C5F]" />
            <div>
              <div className="text-xs font-semibold text-[#172A3A]">Upload PDF Brochure</div>
              <div className="text-[11px] text-[#6B7280]">
                Extract, chunk, and index into ChromaDB
              </div>
            </div>
          </Link>

          <Link
            to="/assistant"
            className="flex items-start gap-3 rounded-md border border-[#E5E7EB] p-3 hover:border-[#007FA3] transition-colors"
          >
            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#002C5F]" />
            <div>
              <div className="text-xs font-semibold text-[#172A3A]">Ask AI Consultant</div>
              <div className="text-[11px] text-[#6B7280]">
                Grounded Q&amp;A with page-level citations
              </div>
            </div>
          </Link>

          <Link
            to="/compare"
            className="flex items-start gap-3 rounded-md border border-[#E5E7EB] p-3 hover:border-[#007FA3] transition-colors"
          >
            <GitCompare className="mt-0.5 h-4 w-4 shrink-0 text-[#002C5F]" />
            <div>
              <div className="text-xs font-semibold text-[#172A3A]">Compare Models &amp; Variants</div>
              <div className="text-[11px] text-[#6B7280]">
                Side-by-side specification matrix
              </div>
            </div>
          </Link>

          <Link
            to="/recommend"
            className="flex items-start gap-3 rounded-md border border-[#E5E7EB] p-3 hover:border-[#007FA3] transition-colors"
          >
            <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#002C5F]" />
            <div>
              <div className="text-xs font-semibold text-[#172A3A]">Vehicle Recommendation</div>
              <div className="text-[11px] text-[#6B7280]">
                Match customer needs to brochure data
              </div>
            </div>
          </Link>
        </section>
      </div>
    </div>
  );
}
