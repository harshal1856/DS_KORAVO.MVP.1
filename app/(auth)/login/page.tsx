'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Brain, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Demo: Skip authentication for MVP
    await new Promise((r) => setTimeout(r, 1000));
    router.push('/');
  };

  const handleDemoAccess = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-verd/10 mb-4"
          >
            <Brain size={32} className="text-verd" />
          </motion.div>
          <h1 className="font-serif italic text-3xl text-cream">KORAVO</h1>
          <p className="font-mono text-xs text-cream-muted uppercase tracking-widest mt-1">
            F&B Adaptive Intelligence
          </p>
        </div>

        {/* Login Card */}
        <div className="card">
          <h2 className="font-serif text-xl text-cream mb-6">Sign in to continue</h2>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label block mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full p-3 bg-ink-800 border border-ink-600 rounded-md font-mono text-sm text-cream focus:outline-none focus:border-verd/50"
              />
            </div>

            <div>
              <label className="label block mb-2">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full p-3 bg-ink-800 border border-ink-600 rounded-md font-mono text-sm text-cream focus:outline-none focus:border-verd/50"
              />
            </div>

            <Button type="submit" loading={loading} className="w-full">
              Sign In
              <ArrowRight size={14} />
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-ink-600" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-ink-900 text-cream-muted">or</span>
            </div>
          </div>

          <Button
            onClick={handleDemoAccess}
            variant="ghost"
            className="w-full"
          >
            Access Demo Dashboard
          </Button>
        </div>

        {/* Footer */}
        <p className="text-center text-cream-muted text-xs mt-6">
          Graph memory · Stateful reasoning · Adaptive intelligence
        </p>
      </motion.div>
    </div>
  );
}
