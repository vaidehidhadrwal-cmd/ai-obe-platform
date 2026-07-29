'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Network,
  Save,
  RotateCcw,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface COPOMappingProps {
  courseCode: string;
  onClose: () => void;
}

const courseOutcomes = [
  { id: 'CO1', text: 'Analyze algorithm complexity using asymptotic notations' },
  { id: 'CO2', text: 'Design efficient data structures and algorithms' },
  { id: 'CO3', text: 'Evaluate memory management techniques' },
  { id: 'CO4', text: 'Apply sorting and searching algorithms' },
  { id: 'CO5', text: 'Understand data representation trade-offs' },
];

const programOutcomes = [
  { id: 'PO1', text: 'Engineering Knowledge' },
  { id: 'PO2', text: 'Problem Analysis' },
  { id: 'PO3', text: 'Design/Development' },
  { id: 'PO4', text: 'Investigation' },
  { id: 'PO5', text: 'Modern Tool Usage' },
  { id: 'PO6', text: 'Engineer & Society' },
];

const levelLabels: Record<number, { label: string; color: string; bg: string }> = {
  0: { label: '-', color: 'text-muted-foreground/40', bg: 'bg-transparent' },
  1: { label: '1', color: 'text-amber-700', bg: 'bg-amber-500/15' },
  2: { label: '2', color: 'text-blue-700', bg: 'bg-blue-500/20' },
  3: { label: '3', color: 'text-green-700', bg: 'bg-green-500/25' },
};

// Initial mock mapping data
const initialMapping: Record<string, Record<string, number>> = {
  CO1: { PO1: 3, PO2: 2, PO3: 1, PO4: 0, PO5: 2, PO6: 0 },
  CO2: { PO1: 2, PO2: 3, PO3: 3, PO4: 1, PO5: 1, PO6: 0 },
  CO3: { PO1: 1, PO2: 2, PO3: 0, PO4: 3, PO5: 0, PO6: 1 },
  CO4: { PO1: 2, PO2: 2, PO3: 2, PO4: 1, PO5: 3, PO6: 0 },
  CO5: { PO1: 3, PO2: 1, PO3: 2, PO4: 2, PO5: 0, PO6: 1 },
};

export function COPOMapping({ courseCode, onClose }: COPOMappingProps) {
  const [mapping, setMapping] = useState(initialMapping);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [isAutoMapping, setIsAutoMapping] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{ co: string; po: string } | null>(null);

  const cycleValue = (co: string, po: string) => {
    const current = mapping[co]?.[po] || 0;
    const next = (current + 1) % 4;
    setMapping((prev) => ({
      ...prev,
      [co]: { ...prev[co], [po]: next },
    }));
    setHasChanges(true);
    setSaved(false);
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setSaved(true);
      setHasChanges(false);
      setTimeout(() => setSaved(false), 3000);
    }, 1000);
  };

  const handleAutoMap = () => {
    setIsAutoMapping(true);
    setTimeout(() => {
      // Simulate AI-suggested mapping
      const autoMapped: Record<string, Record<string, number>> = {
        CO1: { PO1: 3, PO2: 3, PO3: 1, PO4: 2, PO5: 1, PO6: 0 },
        CO2: { PO1: 2, PO2: 2, PO3: 3, PO4: 1, PO5: 2, PO6: 1 },
        CO3: { PO1: 1, PO2: 2, PO3: 1, PO4: 3, PO5: 1, PO6: 2 },
        CO4: { PO1: 2, PO2: 3, PO3: 2, PO4: 1, PO5: 3, PO6: 0 },
        CO5: { PO1: 3, PO2: 1, PO3: 2, PO4: 2, PO5: 1, PO6: 1 },
      };
      setMapping(autoMapped);
      setIsAutoMapping(false);
      setHasChanges(true);
    }, 1500);
  };

  const handleReset = () => {
    setMapping(initialMapping);
    setHasChanges(false);
  };

  // Calculate averages
  const getPoAverage = (poId: string) => {
    const values = courseOutcomes.map((co) => mapping[co.id]?.[poId] || 0);
    const nonZero = values.filter((v) => v > 0);
    return nonZero.length > 0 ? (nonZero.reduce((a, b) => a + b, 0) / nonZero.length).toFixed(1) : '-';
  };

  const getCoAverage = (coId: string) => {
    const values = programOutcomes.map((po) => mapping[coId]?.[po.id] || 0);
    const nonZero = values.filter((v) => v > 0);
    return nonZero.length > 0 ? (nonZero.reduce((a, b) => a + b, 0) / nonZero.length).toFixed(1) : '-';
  };

  const getMappedCount = () => {
    let count = 0;
    courseOutcomes.forEach((co) => {
      programOutcomes.forEach((po) => {
        if ((mapping[co.id]?.[po.id] || 0) > 0) count++;
      });
    });
    return count;
  };

  const totalPossible = courseOutcomes.length * programOutcomes.length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/25">
            <Network className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight">CO-PO Mapping Matrix</h2>
            <p className="text-sm text-muted-foreground">
              Map Course Outcomes to Program Outcomes for{' '}
              <span className="font-semibold text-foreground">{courseCode}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1 text-[10px]">
                <AlertTriangle className="h-3 w-3" />
                Unsaved
              </Badge>
            </motion.div>
          )}
          {saved && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20 gap-1 text-[10px]">
                <CheckCircle2 className="h-3 w-3" />
                Saved
              </Badge>
            </motion.div>
          )}
        </div>
      </div>

      {/* Legend + Actions */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 text-xs">
          <span className="text-muted-foreground font-medium">Correlation levels:</span>
          <div className="flex gap-2">
            {[1, 2, 3].map((level) => (
              <div key={level} className="flex items-center gap-1">
                <div
                  className={`h-6 w-6 rounded-md flex items-center justify-center text-xs font-bold ${levelLabels[level].bg} ${levelLabels[level].color} border border-border/30`}
                >
                  {level}
                </div>
                <span className="text-muted-foreground">
                  {level === 1 ? 'Low' : level === 2 ? 'Medium' : 'High'}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-1">
              <div className="h-6 w-6 rounded-md flex items-center justify-center text-xs text-muted-foreground/40 border border-dashed border-border/30">
                -
              </div>
              <span className="text-muted-foreground">None</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="h-8 text-xs gap-1.5"
            disabled={!hasChanges}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoMap}
            disabled={isAutoMapping}
            className="h-8 text-xs gap-1.5 bg-purple-500/5 hover:bg-purple-500/10 text-purple-600 border-purple-500/20"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isAutoMapping ? 'animate-spin' : ''}`} />
            {isAutoMapping ? 'Mapping...' : 'AI Auto-Map'}
          </Button>
        </div>
      </div>

      {/* Click instruction */}
      <div className="flex items-center gap-2 p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/15 text-xs text-blue-600">
        <Info className="h-3.5 w-3.5 shrink-0" />
        Click any cell to cycle through correlation levels: None → 1 (Low) → 2 (Medium) → 3 (High)
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-border/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider text-muted-foreground border-b border-r border-border/30 min-w-[100px]">
                CO / PO
              </th>
              {programOutcomes.map((po) => (
                <th
                  key={po.id}
                  className="p-3 text-center font-semibold text-xs border-b border-r border-border/30 min-w-[70px]"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-primary font-bold">{po.id}</span>
                    <span className="text-[9px] text-muted-foreground font-normal leading-tight max-w-[60px]">
                      {po.text}
                    </span>
                  </div>
                </th>
              ))}
              <th className="p-3 text-center font-semibold text-xs border-b border-border/30 text-muted-foreground min-w-[50px]">
                Avg
              </th>
            </tr>
          </thead>
          <tbody>
            {courseOutcomes.map((co, coIdx) => (
              <tr
                key={co.id}
                className={`hover:bg-muted/20 transition-colors ${coIdx % 2 === 0 ? '' : 'bg-muted/5'}`}
              >
                <td className="p-3 border-r border-border/30 border-b border-b-border/20">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">{co.id}</span>
                    <span className="text-xs text-muted-foreground truncate max-w-[140px]" title={co.text}>
                      {co.text}
                    </span>
                  </div>
                </td>
                {programOutcomes.map((po) => {
                  const val = mapping[co.id]?.[po.id] || 0;
                  const level = levelLabels[val];
                  const isHovered =
                    hoveredCell?.co === co.id && hoveredCell?.po === po.id;
                  return (
                    <td
                      key={po.id}
                      className="p-2 text-center border-r border-border/30 border-b border-b-border/20"
                    >
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => cycleValue(co.id, po.id)}
                        onMouseEnter={() => setHoveredCell({ co: co.id, po: po.id })}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`h-9 w-9 rounded-lg flex items-center justify-center text-sm font-bold mx-auto cursor-pointer transition-all duration-200 border ${
                          val > 0
                            ? `${level.bg} ${level.color} border-current/10 shadow-sm`
                            : 'border-dashed border-border/40 text-muted-foreground/30 hover:border-primary/30 hover:text-primary/40'
                        } ${isHovered ? 'ring-2 ring-primary/30' : ''}`}
                      >
                        {level.label}
                      </motion.button>
                    </td>
                  );
                })}
                <td className="p-2 text-center border-b border-b-border/20">
                  <span className="text-xs font-semibold text-muted-foreground bg-muted/40 px-2 py-1 rounded-md">
                    {getCoAverage(co.id)}
                  </span>
                </td>
              </tr>
            ))}
            {/* Average row */}
            <tr className="bg-muted/30 border-t border-border/50">
              <td className="p-3 border-r border-border/30 font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                Average
              </td>
              {programOutcomes.map((po) => (
                <td key={po.id} className="p-2 text-center border-r border-border/30">
                  <span className="text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-1 rounded-md">
                    {getPoAverage(po.id)}
                  </span>
                </td>
              ))}
              <td className="p-2 text-center">
                <Badge variant="secondary" className="text-[10px]">
                  {getMappedCount()}/{totalPossible}
                </Badge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span>
          Mapped: <strong className="text-foreground">{getMappedCount()}</strong> / {totalPossible} cells
        </span>
        <span>•</span>
        <span>
          Coverage:{' '}
          <strong className="text-foreground">
            {Math.round((getMappedCount() / totalPossible) * 100)}%
          </strong>
        </span>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving} className="gap-2 min-w-[140px]">
          {isSaving ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Mapping
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
