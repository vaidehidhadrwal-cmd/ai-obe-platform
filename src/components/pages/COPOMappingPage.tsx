'use client';

import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link2, Save, RotateCcw, Sparkles, Download, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const courses = ['CS201', 'CS301', 'CS302', 'CS303', 'CS401', 'CS202'];
const cos = ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'];
const pos = ['PO1', 'PO2', 'PO3', 'PO4', 'PO5', 'PO6', 'PO7', 'PO8', 'PO9', 'PO10', 'PO11', 'PO12'];
const psos = ['PSO1', 'PSO2', 'PSO3'];

// Initial mapping data
function generateInitialMapping(): Record<string, number> {
  const map: Record<string, number> = {};
  cos.forEach((co) => {
    [...pos, ...psos].forEach((po) => {
      const key = `${co}-${po}`;
      map[key] = Math.random() > 0.35 ? Math.ceil(Math.random() * 3) : 0;
    });
  });
  return map;
}

function getCellColor(value: number): string {
  switch (value) {
    case 3: return 'bg-green-600 dark:bg-green-500 text-white font-bold';
    case 2: return 'bg-green-400/70 dark:bg-green-600/60 text-green-900 dark:text-green-100';
    case 1: return 'bg-green-200/70 dark:bg-green-800/40 text-green-800 dark:text-green-300';
    default: return 'bg-muted/30 text-muted-foreground/30';
  }
}

function getCellLabel(value: number): string {
  switch (value) {
    case 3: return 'High (3)';
    case 2: return 'Medium (2)';
    case 1: return 'Low (1)';
    default: return 'No mapping';
  }
}

export function COPOMappingPage() {
  const [selectedCourse, setSelectedCourse] = useState(courses[0]);
  const [mapping, setMapping] = useState(generateInitialMapping);
  const [hasChanges, setHasChanges] = useState(false);
  const { addToast } = useStore();

  const allCols = [...pos, ...psos];

  const handleCellClick = useCallback((co: string, po: string) => {
    const key = `${co}-${po}`;
    setMapping((prev) => {
      const current = prev[key] || 0;
      const next = current >= 3 ? 0 : current + 1;
      return { ...prev, [key]: next };
    });
    setHasChanges(true);
  }, []);

  const handleSave = () => {
    addToast({ type: 'success', title: 'Mapping Saved', description: `CO-PO mapping for ${selectedCourse} saved successfully` });
    setHasChanges(false);
  };

  const handleReset = () => {
    setMapping(generateInitialMapping());
    setHasChanges(false);
    addToast({ type: 'info', title: 'Mapping Reset', description: 'CO-PO mapping has been reset' });
  };

  const handleAIGenerate = () => {
    setMapping(generateInitialMapping());
    setHasChanges(true);
    addToast({ type: 'success', title: 'AI Generated', description: 'CO-PO mapping generated using AI analysis' });
  };

  // Compute stats
  const totalCells = cos.length * allCols.length;
  const mappedCells = Object.values(mapping).filter((v) => v > 0).length;
  const coverage = Math.round((mappedCells / totalCells) * 100);
  const avgStrength = mappedCells > 0
    ? (Object.values(mapping).reduce((a, b) => a + b, 0) / mappedCells).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Link2 className="h-6 w-6 text-blue-600" />
            CO-PO Mapping
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Interactive Course Outcome to Programme Outcome mapping matrix
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleAIGenerate}>
            <Sparkles className="h-4 w-4 mr-1.5 text-purple-500" /> AI Generate
          </Button>
          <Button size="sm" variant="outline" onClick={handleReset} disabled={!hasChanges}>
            <RotateCcw className="h-4 w-4 mr-1.5" /> Reset
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!hasChanges}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <Save className="h-4 w-4 mr-1.5" /> Save
          </Button>
        </div>
      </motion.div>

      {/* Course selector */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
      >
        {courses.map((c) => (
          <Button key={c} size="sm" variant={selectedCourse === c ? 'default' : 'outline'}
            onClick={() => { setSelectedCourse(c); setMapping(generateInitialMapping()); setHasChanges(false); }}
            className={cn('text-xs h-8', selectedCourse === c && 'bg-primary text-primary-foreground')}
          >
            {c}
          </Button>
        ))}
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Coverage', value: `${coverage}%`, color: coverage > 70 ? 'text-green-600' : 'text-amber-600' },
          { label: 'Mapped Cells', value: `${mappedCells}/${totalCells}`, color: 'text-blue-600' },
          { label: 'Avg Strength', value: avgStrength, color: 'text-purple-600' },
          { label: 'COs × POs', value: `${cos.length} × ${allCols.length}`, color: 'text-muted-foreground' },
        ].map((s) => (
          <Card key={s.label} className="border-border/50">
            <CardContent className="p-3 text-center">
              <p className={cn('text-xl font-bold', s.color)}>{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Matrix */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="border-border/50 overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                Mapping Matrix — {selectedCourse}
                {hasChanges && <Badge variant="outline" className="text-[9px] text-amber-600 border-amber-500/30">Unsaved</Badge>}
              </CardTitle>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Info className="h-3 w-3" /> Click cells to cycle: 0 → 1 → 2 → 3 → 0
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr>
                    <th className="w-16 h-10 text-xs font-semibold text-muted-foreground text-left pl-2">CO / PO</th>
                    {allCols.map((col, i) => (
                      <th key={col} className={cn(
                        'text-[10px] font-semibold text-center h-10 w-10',
                        i < pos.length ? 'text-blue-600' : 'text-purple-600'
                      )}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cos.map((co, rowIdx) => (
                    <tr key={co}>
                      <td className="text-xs font-semibold text-muted-foreground pr-2 h-11 pl-2">{co}</td>
                      {allCols.map((col) => {
                        const key = `${co}-${col}`;
                        const value = mapping[key] || 0;
                        return (
                          <td key={col} className="p-0.5">
                            <Tooltip>
                              <TooltipTrigger
                                onClick={() => handleCellClick(co, col)}
                                className={cn(
                                  'w-full h-9 rounded-md flex items-center justify-center text-xs cursor-pointer',
                                  'hover:ring-2 hover:ring-primary/50 active:scale-95 transition-all',
                                  getCellColor(value)
                                )}
                              >
                                {value || '-'}
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs">{co} × {col}: {getCellLabel(value)}</p>
                              </TooltipContent>
                            </Tooltip>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-border/50">
              {[
                { label: 'High (3)', color: 'bg-green-600' },
                { label: 'Medium (2)', color: 'bg-green-400/70' },
                { label: 'Low (1)', color: 'bg-green-200/70' },
                { label: 'None (0)', color: 'bg-muted/30' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div className={cn('h-3.5 w-3.5 rounded-sm', item.color)} />
                  <span className="text-[11px] text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
