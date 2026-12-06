import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F6F7]">
      {/* Left Brand Panel */}
      <div className="bg-[#002C5F] text-white lg:w-5/12 flex flex-col justify-between p-8 sm:p-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white text-[#002C5F]">
              <Car className="h-6 w-6" />
            </div>
            <div>
              <div className="text-base font-bold tracking-wide">HYUNDAI</div>
              <div className="text-xs text-white/75">AI Automotive Assistant</div>
            </div>
          </div>

          <div className="mt-12 max-w-md">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Create Your Automotive Consultant Workspace
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/80">
              Manage your own Hyundai PDF brochure library, run semantic retrieval across vehicle
              specifications, and deliver accurate, citation-backed recommendations.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6 text-xs text-white/70">
          Enterprise Automotive Intelligence Platform &bull; Grounded RAG Architecture
        </div>
      </div>

      {/* Right Register Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-lg border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-[#172A3A]">Create an account</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Register to start uploading Hyundai brochures and using the AI assistant.
          </p>

          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-[#172A3A] placeholder-[#6B7280]/60 focus:border-[#007FA3] focus:outline-none focus:ring-1 focus:ring-[#007FA3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="consultant@hyundai.com"
                  className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-[#172A3A] placeholder-[#6B7280]/60 focus:border-[#007FA3] focus:outline-none focus:ring-1 focus:ring-[#007FA3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#172A3A]">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-[#172A3A] placeholder-[#6B7280]/60 focus:border-[#007FA3] focus:outline-none focus:ring-1 focus:ring-[#007FA3]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#002C5F] py-2.5 text-sm font-semibold text-white hover:bg-[#172A3A] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#6B7280]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#007FA3] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
