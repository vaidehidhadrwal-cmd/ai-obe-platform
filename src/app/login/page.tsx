'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { UserRole } from '@/types/user';
import { MOCK_USERS, setCurrentUser } from '@/lib/auth';

interface RoleCard {
  role: UserRole;
  label: string;
  subtitle: string;
  icon: string;
  gradient: string;
  shadow: string;
}

const roleCards: RoleCard[] = [
  {
    role: UserRole.STUDENT,
    label: 'Login as Student',
    subtitle: 'Rahul Sharma \u00b7 B.Tech CSE \u00b7 Sem 5',
    icon: '\uD83C\uDF93',
    gradient: 'from-blue-500 to-cyan-400',
    shadow: 'shadow-blue-500/25',
  },
  {
    role: UserRole.FACULTY,
    label: 'Login as Faculty',
    subtitle: 'Dr. Priya Singh \u00b7 CSE Department',
    icon: '\uD83D\uDC69\u200D\uD83C\uDFEB',
    gradient: 'from-violet-500 to-purple-400',
    shadow: 'shadow-violet-500/25',
  },
  {
    role: UserRole.ADMIN,
    label: 'Login as Admin',
    subtitle: 'Prof. Rajesh Kumar \u00b7 HOD',
    icon: '\uD83D\uDEE1\uFE0F',
    gradient: 'from-amber-500 to-orange-400',
    shadow: 'shadow-amber-500/25',
  },
];

export default function LoginPage() {
  const router = useRouter();

  const handleLogin = (role: UserRole) => {
    const user = MOCK_USERS[role];
    setCurrentUser(user);
    router.push('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
      {/* Background decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md space-y-8"
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            OBE Platform
          </h1>
          <p className="text-slate-400 text-sm">
            Select a role to continue to the dashboard
          </p>
        </div>

        {/* Role selection cards */}
        <div className="space-y-4">
          {roleCards.map((card: RoleCard, i: number) => (
            <motion.button
              key={card.role}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 * i, duration: 0.4 }}
              onClick={() => handleLogin(card.role)}
              className={[
                'group relative w-full flex items-center gap-4 rounded-xl',
                'border border-white/10 bg-white/5 p-4 text-left',
                'backdrop-blur-sm transition-all duration-200',
                'hover:border-white/20 hover:bg-white/10 hover:shadow-lg',
                'active:scale-[0.98]',
              ].join(' ')}
            >
              {/* Icon circle */}
              <span
                className={[
                  'flex h-12 w-12 shrink-0 items-center justify-center',
                  'rounded-lg bg-gradient-to-br text-2xl',
                  'shadow-md transition-transform duration-200',
                  'group-hover:scale-110',
                  card.gradient,
                ].join(' ')}
              >
                {card.icon}
              </span>

              {/* Text */}
              <div>
                <p className="font-semibold text-white">{card.label}</p>
                <p className="text-xs text-slate-400">{card.subtitle}</p>
              </div>

              {/* Arrow */}
              <svg
                className="ml-auto h-5 w-5 text-slate-500 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </motion.button>
          ))}
        </div>

        {/* Footer note */}
        <p className="text-center text-xs text-slate-600">
          Demo mode &mdash; no real authentication required
        </p>
      </motion.div>
    </div>
  );
}
