'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Send, Star, ThumbsUp, ThumbsDown, Clock, CheckCircle2,
  Filter, Search, ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

interface FeedbackItem {
  id: string;
  from: string;
  role: string;
  course: string;
  courseCode: string;
  message: string;
  rating: number;
  type: 'suggestion' | 'issue' | 'praise' | 'question';
  status: 'open' | 'resolved' | 'in-progress';
  date: string;
  replies: number;
}

const mockFeedback: FeedbackItem[] = [
  {
    id: '1', from: 'Dr. Sharma', role: 'HoD', course: 'Operating Systems', courseCode: 'CS301',
    message: 'The CO-PO mapping for this course needs to better align with PO5 and PO6. Consider adding more application-level outcomes.',
    rating: 4, type: 'suggestion', status: 'open', date: '2 hours ago', replies: 2,
  },
  {
    id: '2', from: 'Prof. Mehta', role: 'Reviewer', course: 'Data Structures', courseCode: 'CS201',
    message: 'Excellent course outcomes! The Bloom\'s taxonomy distribution is well-balanced. Approved.',
    rating: 5, type: 'praise', status: 'resolved', date: '1 day ago', replies: 1,
  },
  {
    id: '3', from: 'Dr. Gupta', role: 'Faculty', course: 'Machine Learning', courseCode: 'CS401',
    message: 'The prerequisite chain for this course needs clarification. Students struggle with linear algebra concepts.',
    rating: 3, type: 'issue', status: 'in-progress', date: '3 days ago', replies: 4,
  },
  {
    id: '4', from: 'Student Council', role: 'Student', course: 'Web Development', courseCode: 'CS202',
    message: 'Can we add more practical project-based assessments? The current evaluation seems too theory-heavy.',
    rating: 4, type: 'question', status: 'open', date: '5 days ago', replies: 0,
  },
  {
    id: '5', from: 'Dr. Patel', role: 'Faculty', course: 'Database Management', courseCode: 'CS302',
    message: 'CO3 and CO4 have overlapping verbs. Suggest differentiating with Apply vs Analyze levels.',
    rating: 3, type: 'suggestion', status: 'open', date: '1 week ago', replies: 1,
  },
];

const typeConfig = {
  suggestion: { color: 'bg-blue-500/10 text-blue-600 border-blue-500/20', icon: '💡' },
  issue: { color: 'bg-red-500/10 text-red-600 border-red-500/20', icon: '⚠️' },
  praise: { color: 'bg-green-500/10 text-green-600 border-green-500/20', icon: '🌟' },
  question: { color: 'bg-purple-500/10 text-purple-600 border-purple-500/20', icon: '❓' },
};

const statusConfig = {
  open: { color: 'bg-amber-500/10 text-amber-600 border-amber-500/20', label: 'Open' },
  resolved: { color: 'bg-green-500/10 text-green-600 border-green-500/20', label: 'Resolved' },
  'in-progress': { color: 'bg-blue-500/10 text-blue-600 border-blue-500/20', label: 'In Progress' },
};

export function FeedbackPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const { addToast } = useStore();

  const filtered = mockFeedback.filter((f) => {
    const matchSearch = f.message.toLowerCase().includes(search.toLowerCase()) ||
      f.course.toLowerCase().includes(search.toLowerCase()) || f.from.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || f.type === filter || f.status === filter;
    return matchSearch && matchFilter;
  });

  const handleReply = (id: string) => {
    if (!replyText.trim()) return;
    addToast({ type: 'success', title: 'Reply Sent', description: 'Your response has been posted' });
    setReplyText('');
  };

  const handleResolve = (id: string) => {
    addToast({ type: 'success', title: 'Feedback Resolved', description: 'Marked as resolved' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-blue-600" />
            Feedback Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and respond to curriculum feedback
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Badge variant="outline" className="text-xs gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {mockFeedback.filter((f) => f.status === 'open').length} Open
          </Badge>
        </div>
      </motion.div>

      {/* Search and filters */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search feedback..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {['all', 'suggestion', 'issue', 'praise', 'question', 'open', 'resolved'].map((f) => (
            <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}
              className={cn('text-[11px] h-7 capitalize', filter === f && 'bg-primary text-primary-foreground')}
            >
              {f}
            </Button>
          ))}
        </div>
      </motion.div>

      {/* Feedback list */}
      <div className="space-y-3">
        {filtered.map((item, index) => {
          const type = typeConfig[item.type];
          const status = statusConfig[item.status];
          const isExpanded = expandedId === item.id;

          return (
            <motion.div key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + index * 0.05 }}
            >
              <Card className={cn('border-border/50 transition-all duration-300 hover:shadow-md', isExpanded && 'ring-1 ring-primary/20')}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : item.id)}>
                    <span className="text-xl">{type.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-semibold">{item.from}</span>
                        <Badge variant="outline" className="text-[9px] h-4">{item.role}</Badge>
                        <span className="text-xs text-muted-foreground">on {item.courseCode}</span>
                        <Badge variant="outline" className={cn('text-[9px] h-4 ml-auto', type.color)}>
                          {item.type}
                        </Badge>
                        <Badge variant="outline" className={cn('text-[9px] h-4', status.color)}>
                          {status.label}
                        </Badge>
                      </div>
                      <p className={cn('text-sm text-muted-foreground', !isExpanded && 'line-clamp-2')}>
                        {item.message}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{item.date}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{item.replies} replies</span>
                        <span className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star key={i} className={cn('h-3 w-3', i < item.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30')} />
                          ))}
                        </span>
                      </div>
                    </div>
                    <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform shrink-0', isExpanded && 'rotate-180')} />
                  </div>

                  {/* Expanded section */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 pt-3 border-t border-border/50 space-y-3">
                          <div className="flex items-center gap-2">
                            <Input placeholder="Write a reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)}
                              className="flex-1 h-9 text-sm"
                            />
                            <Button size="sm" onClick={() => handleReply(item.id)} disabled={!replyText.trim()} className="h-9">
                              <Send className="h-3.5 w-3.5 mr-1" /> Reply
                            </Button>
                          </div>
                          <div className="flex gap-2">
                            {item.status !== 'resolved' && (
                              <Button size="sm" variant="outline" onClick={() => handleResolve(item.id)}
                                className="text-xs h-7 text-green-600 border-green-500/20 hover:bg-green-500/10"
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Mark Resolved
                              </Button>
                            )}
                            <Button size="sm" variant="outline" className="text-xs h-7">
                              <ThumbsUp className="h-3 w-3 mr-1" /> Helpful
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <MessageSquare className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-medium">No feedback found</p>
          <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
        </motion.div>
      )}
    </div>
  );
}
