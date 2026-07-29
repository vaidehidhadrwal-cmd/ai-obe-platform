import { UserRole, type User } from '@/types/user';

// ── Local-storage key ──────────────────────────────────────────────
const AUTH_KEY = 'obe_current_user';

// ── Mock users ─────────────────────────────────────────────────────
export const MOCK_USERS: Record<UserRole, User> = {
  [UserRole.STUDENT]: {
    id: 'stu-001',
    name: 'Rahul Sharma',
    email: 'rahul.sharma@university.edu',
    role: UserRole.STUDENT,
    department: 'Computer Science & Engineering',
    program: 'B.Tech CSE',
    semester: 5,
    avatar: '/avatars/student.png',
  },
  [UserRole.FACULTY]: {
    id: 'fac-001',
    name: 'Dr. Priya Singh',
    email: 'priya.singh@university.edu',
    role: UserRole.FACULTY,
    department: 'Computer Science & Engineering',
    avatar: '/avatars/faculty.png',
  },
  [UserRole.ADMIN]: {
    id: 'adm-001',
    name: 'Prof. Rajesh Kumar',
    email: 'rajesh.kumar@university.edu',
    role: UserRole.ADMIN,
    department: 'Computer Science & Engineering',
    avatar: '/avatars/admin.png',
  },
};

// ── Auth helpers ───────────────────────────────────────────────────

/** Read the current user from localStorage (returns null if not logged in). */
export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

/** Persist a user object to localStorage. */
export function setCurrentUser(user: User): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

/** Clear the current session. */
export function logout(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_KEY);
}
