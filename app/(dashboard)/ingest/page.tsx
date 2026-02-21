'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { CSVDropzone } from '@/components/ingest/CSVDropzone';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatRelativeTime } from '@/lib/utils';
import { Database, Activity, Check, AlertCircle, Upload, Play } from 'lucide-react';
import Papa from 'papaparse';

interface IngestActivity {
  id: string;
  type: string;
  rows: number;
  timestamp: string;
  status: 'success' | 'error';
  message?: string;
}

interface PendingFile {
  file: File;
  type: string;
  rows: number;
}

export default function IngestPage() {
  const [activities, setActivities] = useState<IngestActivity[]>([]);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [graphStats, setGraphStats] = useState({
    nodes: 0,
    edges: 0,
    communities: 0,
  });

  // Auto-detect CSV type from filename or columns
  const detectType = (filename: string, columns: string[]): string => {
    const name = filename.toLowerCase();
    if (name.includes('inventory') || columns.includes('shelf_life_remaining_pct') || columns.includes('batch_no')) {
      return 'inventory';
    }
    if (name.includes('sales') || columns.includes('total_revenue') || columns.includes('qty_delivered')) {
      return 'sales';
    }
    if (name.includes('financial') || columns.includes('transaction_type') || columns.includes('damage_reason')) {
      return 'financial';
    }
    if (name.includes('exception') || columns.includes('exception_type') || columns.includes('coverage_pct')) {
      return 'exceptions';
    }
    return 'inventory'; // default
  };

  const handleUpload = async (files: FileList, tableType: string) => {
    // Parse files and auto-detect types
    const newPending: PendingFile[] = [];
    
    for (const file of Array.from(files)) {
      const text = await file.text();
      const result = Papa.parse(text, { header: true, skipEmptyLines: true });
      const columns = result.meta.fields || [];
      const detectedType = detectType(file.name, columns);
      
      newPending.push({
        file,
        type: detectedType,
        rows: result.data.length,
      });
    }
    
    setPendingFiles(prev => [...prev, ...newPending]);
  };

  const uploadAllFiles = async () => {
    if (pendingFiles.length === 0) return;
    
    setUploading(true);
    
    const allRows: Record<string, any[]> = {
      inventory_rows: [],
      sales_rows: [],
      financial_rows: [],
      exceptions_rows: [],
    };

    const keyMap: Record<string, string> = {
      inventory: 'inventory_rows',
      sales: 'sales_rows',
      financial: 'financial_rows',
      exceptions: 'exceptions_rows',
    };

    // Parse all pending files
    for (const pending of pendingFiles) {
      const text = await pending.file.text();
      const result = Papa.parse(text, { header: true, skipEmptyLines: true });
      allRows[keyMap[pending.type]].push(...result.data);
    }

    const totalRows = Object.values(allRows).flat().length;
    const typesSummary = pendingFiles.map(f => f.type).join(', ');

    try {
      const res = await fetch('/api/ingest/csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: 'default',
          ...allRows,
        }),
      });

      if (!res.ok) throw new Error('Ingest failed');

      const data = await res.json();

      setActivities((prev) => [
        {
          id: Date.now().toString(),
          type: typesSummary,
          rows: totalRows,
          timestamp: new Date().toISOString(),
          status: 'success',
          message: `Graph: ${data.graph_stats.nodes} nodes, ${data.graph_stats.edges} edges, ${data.graph_stats.communities} communities`,
        },
        ...prev,
      ]);

      setGraphStats({
        nodes: data.graph_stats.nodes,
        edges: data.graph_stats.edges,
        communities: data.graph_stats.communities,
      });
      
      setPendingFiles([]);
    } catch (err) {
      setActivities((prev) => [
        {
          id: Date.now().toString(),
          type: typesSummary,
          rows: totalRows,
          timestamp: new Date().toISOString(),
          status: 'error',
          message: err instanceof Error ? err.message : 'Unknown error',
        },
        ...prev,
      ]);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream">Data Ingestion Hub</h1>
        <p className="text-cream-muted mt-1">
          Upload CSV files to build your business knowledge graph
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Upload Section */}
        <div className="col-span-8 space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardLabel variant="verd">CSV Upload</CardLabel>
                <CardTitle className="mt-1">Import Business Data</CardTitle>
              </div>
              <Database size={20} className="text-cream-muted" />
            </CardHeader>
            <CSVDropzone onUpload={handleUpload} />
            
            {/* Pending Files with Auto-Detected Types */}
            {pendingFiles.length > 0 && (
              <div className="mt-4 space-y-3">
                <h4 className="text-cream-muted text-sm">Files to upload (auto-detected types):</h4>
                {pendingFiles.map((pf, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-ink-800 rounded-md">
                    <div className="flex items-center gap-3">
                      <Upload size={16} className="text-verd" />
                      <span className="text-cream text-sm">{pf.file.name}</span>
                      <Badge variant={pf.type === 'inventory' ? 'amber' : pf.type === 'sales' ? 'blue' : pf.type === 'financial' ? 'purple' : 'red'}>
                        {pf.type}
                      </Badge>
                    </div>
                    <span className="text-cream-muted text-xs">{pf.rows} rows</span>
                  </div>
                ))}
                <Button onClick={uploadAllFiles} loading={uploading} className="w-full">
                  <Play size={16} className="mr-2" />
                  Upload All & Build Graph
                </Button>
              </div>
            )}
          </Card>

          {/* Graph Stats */}
          {graphStats.nodes > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="verd">
                <CardHeader>
                  <CardTitle>Business Graph Built</CardTitle>
                  <Badge variant="live" dot>
                    Active
                  </Badge>
                </CardHeader>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-ink-800 rounded-lg">
                    <p className="metric">{graphStats.nodes.toLocaleString()}</p>
                    <p className="label mt-2">Nodes</p>
                  </div>
                  <div className="text-center p-4 bg-ink-800 rounded-lg">
                    <p className="metric">{graphStats.edges.toLocaleString()}</p>
                    <p className="label mt-2">Edges</p>
                  </div>
                  <div className="text-center p-4 bg-ink-800 rounded-lg">
                    <p className="metric">{graphStats.communities}</p>
                    <p className="label mt-2">Communities</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </div>

        {/* Activity Feed */}
        <div className="col-span-4">
          <Card className="h-full">
            <CardHeader>
              <div>
                <CardLabel>Activity</CardLabel>
                <CardTitle className="mt-1 flex items-center gap-2">
                  <Activity size={18} className="text-verd" />
                  Ingestion Log
                </CardTitle>
              </div>
            </CardHeader>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              <AnimatePresence mode="popLayout">
                {activities.map((activity) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="log-entry"
                  >
                    <span className="log-ts">
                      {formatRelativeTime(activity.timestamp)}
                    </span>
                    {activity.status === 'success' ? (
                      <Check size={12} className="text-verd shrink-0" />
                    ) : (
                      <AlertCircle size={12} className="text-signal-red shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <span
                        className={
                          activity.status === 'success' ? 'log-ok' : 'log-err'
                        }
                      >
                        {activity.type}
                      </span>
                      <span className="text-cream-muted ml-1">
                        · {activity.rows} rows
                      </span>
                      {activity.message && (
                        <p className="text-cream-muted truncate text-[10px] mt-0.5">
                          {activity.message}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {activities.length === 0 && (
                <p className="text-cream-muted text-center py-8 text-sm">
                  No ingestion activity yet
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Sample Data Info */}
      <Card>
        <CardHeader>
          <CardTitle>Expected CSV Formats</CardTitle>
        </CardHeader>
        <div className="grid grid-cols-4 gap-4">
          <FormatCard
            title="Inventory"
            columns={['sku_id', 'batch_no', 'shelf_life_remaining_pct', 'cost_per_unit', 'is_damaged', 'stock_status']}
          />
          <FormatCard
            title="Sales"
            columns={['sku_id', 'outlet_id', 'channel', 'region', 'qty_delivered', 'total_revenue', 'discount_pct']}
          />
          <FormatCard
            title="Financial"
            columns={['sku_id', 'transaction_type', 'total_value', 'damage_reason']}
          />
          <FormatCard
            title="Exceptions"
            columns={['outlet_id', 'exception_type', 'shift', 'coverage_pct', 'occurred_at']}
          />
        </div>
      </Card>
    </div>
  );
}

function FormatCard({ title, columns }: { title: string; columns: string[] }) {
  return (
    <div className="p-4 bg-ink-800 rounded-lg">
      <h4 className="font-serif text-cream mb-2">{title}</h4>
      <ul className="space-y-1">
        {columns.map((col) => (
          <li key={col} className="font-mono text-[10px] text-cream-muted">
            {col}
          </li>
        ))}
      </ul>
    </div>
  );
}
