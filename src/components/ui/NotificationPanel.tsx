'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  FileCheck,
  Sparkles,
  Server,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { notifications } from '@/lib/data';
import { cn } from '@/lib/utils';

const typeConfig = {
  review: {
    icon: FileCheck,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10',
  },
  ai: {
    icon: Sparkles,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
  },
  system: {
    icon: Server,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
};

interface NotificationPanelProps {
  onClose: () => void;
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.15 }}
      className="absolute top-full right-0 mt-2 w-[360px] bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 pb-3">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-sm">Notifications</h3>
          <Badge
            variant="secondary"
            className="text-[10px] px-1.5 h-4 bg-red-500/10 text-red-500 border-0"
          >
            {notifications.filter((n) => !n.read).length} new
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="text-[11px] h-7 text-muted-foreground hover:text-foreground"
          >
            <CheckCheck className="h-3 w-3 mr-1" />
            Mark all read
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <Separator />

      {/* Notifications list */}
      <div className="max-h-[400px] overflow-y-auto">
        {notifications.map((notification, i) => {
          const config = typeConfig[notification.type];
          const Icon = config.icon;

          return (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                'flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer border-b border-border/50 last:border-0',
                !notification.read && 'bg-primary/[0.02]'
              )}
            >
              <div
                className={cn(
                  'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                  config.bg
                )}
              >
                <Icon className={cn('h-4 w-4', config.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium line-clamp-1">
                    {notification.title}
                  </p>
                  {!notification.read && (
                    <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                  {notification.description}
                </p>
                <p className="text-[10px] text-muted-foreground/70 mt-1">
                  {notification.timestamp}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <Separator />

      <div className="p-3 flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-primary hover:text-primary/80 w-full"
        >
          View all notifications
        </Button>
      </div>
    </motion.div>
  );
}
