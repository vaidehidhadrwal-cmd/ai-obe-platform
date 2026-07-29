'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { bloomsData } from '@/lib/data';

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-card border border-border rounded-lg shadow-lg px-3 py-2">
        <p className="text-sm font-semibold" style={{ color: data.color }}>
          {data.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {data.count} COs ({data.value}%)
        </p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({
  payload,
  activeIndex,
  onHover,
}: {
  payload?: any;
  activeIndex: number | null;
  onHover: (index: number | null) => void;
}) => {
  if (!payload) return null;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
      {payload.map((entry: any, index: number) => (
        <div
          key={entry.value}
          className="flex items-center gap-2 cursor-pointer group"
          onMouseEnter={() => onHover(index)}
          onMouseLeave={() => onHover(null)}
        >
          <div
            className="h-2.5 w-2.5 rounded-full shrink-0 transition-transform group-hover:scale-125"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-[11px] text-muted-foreground group-hover:text-foreground transition-colors truncate">
            {entry.value}
          </span>
          <span className="text-[11px] font-semibold ml-auto">
            {bloomsData[index].value}%
          </span>
        </div>
      ))}
    </div>
  );
};

export function BloomsTaxonomyChart() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8, duration: 0.4 }}
    >
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Bloom&apos;s Taxonomy</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[220px] relative">
            {mounted && (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bloomsData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  animationBegin={800}
                  animationDuration={1200}
                >
                  {bloomsData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="transparent"
                      style={{
                        opacity:
                          activeIndex === null || activeIndex === index
                            ? 1
                            : 0.3,
                        transform:
                          activeIndex === index
                            ? 'scale(1.05)'
                            : 'scale(1)',
                        transformOrigin: 'center',
                        transition: 'all 0.3s ease',
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            )}

            {/* Center text */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <p className="text-2xl font-bold">156</p>
                <p className="text-[10px] text-muted-foreground">Total COs</p>
              </div>
            </div>
          </div>

          <CustomLegend
            payload={bloomsData.map((d) => ({
              value: d.name,
              color: d.color,
            }))}
            activeIndex={activeIndex}
            onHover={setActiveIndex}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}
