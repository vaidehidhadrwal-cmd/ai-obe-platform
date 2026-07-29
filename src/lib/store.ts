'use client';

/**
 * Lightweight global store using React context.
 * Manages dashboard-wide state: active nav, toasts, notifications, etc.
 */

import React, { createContext, useContext, useReducer, useCallback } from 'react';

// ── Types ──────────────────────────────────────────────────────────
export type NavPage =
  | 'dashboard'
  | 'programs'
  | 'courses'
  | 'co-po-mapping'
  | 'analytics'
  | 'feedback'
  | 'settings';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface AppState {
  activePage: NavPage;
  toasts: Toast[];
  aiPanelOpen: boolean;
  searchOpen: boolean;
}

type Action =
  | { type: 'SET_PAGE'; page: NavPage }
  | { type: 'ADD_TOAST'; toast: Toast }
  | { type: 'REMOVE_TOAST'; id: string }
  | { type: 'TOGGLE_AI_PANEL' }
  | { type: 'SET_AI_PANEL'; open: boolean }
  | { type: 'SET_SEARCH'; open: boolean };

const initialState: AppState = {
  activePage: 'dashboard',
  toasts: [],
  aiPanelOpen: false,
  searchOpen: false,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_PAGE':
      return { ...state, activePage: action.page };
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.toast] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    case 'TOGGLE_AI_PANEL':
      return { ...state, aiPanelOpen: !state.aiPanelOpen };
    case 'SET_AI_PANEL':
      return { ...state, aiPanelOpen: action.open };
    case 'SET_SEARCH':
      return { ...state, searchOpen: action.open };
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────────
interface StoreContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  setPage: (page: NavPage) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const setPage = useCallback((page: NavPage) => {
    dispatch({ type: 'SET_PAGE', page });
  }, []);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dispatch({ type: 'ADD_TOAST', toast: { ...toast, id } });
    // Auto-dismiss after 4 seconds
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', id }), 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_TOAST', id });
  }, []);

  return React.createElement(
    StoreContext.Provider,
    { value: { state, dispatch, setPage, addToast, removeToast } },
    children
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
